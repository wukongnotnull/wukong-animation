import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readSubtitleTranslations, translateCaptions, splitCaptions, SUBTITLE_TRANSLATIONS } from '../../plugin/engine/core/subtitle-srt.mjs';

function film(t, content) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-subtitle-en-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  if (content !== undefined) fs.writeFileSync(path.join(dir, SUBTITLE_TRANSLATIONS), typeof content === 'string' ? content : JSON.stringify(content));
  return dir;
}

test('no translation file means Chinese-only subtitles', t => {
  assert.equal(readSubtitleTranslations(film(t)), null);
});

test('translations match segments regardless of punctuation and whitespace', t => {
  const translations = readSubtitleTranslations(film(t, { '第一句。': 'First line.', '还有 一句': 'One more.' }));
  const captions = translateCaptions([
    { text: '第一句', start: 0, end: 1 },
    { text: '还有一句！', start: 1, end: 2 },
    { text: '第一句。', start: 2, end: 3 },
  ], translations);
  assert.deepEqual(captions.map(c => c.en), ['First line.', 'One more.', 'First line.']);
});

test('a segment without a translation is reported by its text', t => {
  const translations = readSubtitleTranslations(film(t, { '第一句': 'First line.', '空的': '  ' }));
  assert.throws(() => translateCaptions([{ text: '第一句', start: 0, end: 1 }, { text: '第二句', start: 1, end: 2 }, { text: '空的', start: 2, end: 3 }], translations), /subtitles\.en\.json.*第二句.*空的/s);
});

test('a malformed translation file is rejected', t => {
  assert.throws(() => readSubtitleTranslations(film(t, '[1]')), /subtitles\.en\.json/);
  assert.throws(() => readSubtitleTranslations(film(t, '{bad')), /subtitles\.en\.json/);
  assert.throws(() => readSubtitleTranslations(film(t, { '第一句': 3 })), /subtitles\.en\.json/);
});

const zhWidth = text => [...text.replace(/[\p{P}\s]/gu, '')].reduce((n, ch) => n + (/[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/u.test(ch) ? 1 : 0.5), 0);

test('short captions are left untouched', () => {
  const captions = [{ text: '第一句', en: 'First line.', start: 0, end: 1 }];
  assert.deepEqual(splitCaptions(captions, [1920, 1080]), captions);
});

test('a long Chinese caption is split at punctuation into pieces that fit and cover the same time', () => {
  const text = '他让模型用 Blender 复原了 1851 年的伦敦水晶宫，整个过程只用了不到十分钟，结果让所有人都很意外。';
  const pieces = splitCaptions([{ text, start: 10, end: 20 }], [1920, 1080]);
  assert.ok(pieces.length >= 3);
  assert.equal(pieces.map(p => p.text).join(''), text);
  for (const piece of pieces) assert.ok(zhWidth(piece.text) <= 18, piece.text);
  assert.ok(pieces.every(p => !/^(lender|851)|(Blende|185)$/.test(p.text.trim())), '不切开单词和数字');
  assert.equal(pieces[0].start, 10);
  assert.equal(pieces.at(-1).end, 20);
  pieces.slice(1).forEach((p, i) => assert.equal(p.start, pieces[i].end));
  assert.ok(pieces.every(p => p.end > p.start));
});

test('a clause without punctuation is cut evenly, and portrait frames use a smaller limit', () => {
  const text = '这是一句完全没有任何标点符号但是又特别特别长的中文台词';
  const landscape = splitCaptions([{ text, start: 0, end: 4 }], [1920, 1080]).map(p => p.text);
  assert.equal(landscape.length, 2);
  assert.ok(Math.abs(landscape[0].length - landscape[1].length) <= 1);
  const portrait = splitCaptions([{ text, start: 0, end: 4 }], [1080, 1920]).map(p => p.text);
  assert.ok(portrait.length > landscape.length);
  for (const piece of portrait) assert.ok(zhWidth(piece) <= 12);
});

test('Chinese and English are split into the same number of pieces between words', () => {
  const en = 'This sentence is short in Chinese but the English translation happens to be really quite long indeed.';
  const pieces = splitCaptions([{ text: '中文很短的一句话', en, start: 0, end: 3 }], [1920, 1080]);
  assert.ok(pieces.length >= 3);
  assert.equal(pieces.map(p => p.text).join(''), '中文很短的一句话');
  assert.equal(pieces.map(p => p.en).join(' '), en);
  for (const piece of pieces) { assert.ok(piece.en.length <= 45, piece.en); assert.ok(piece.text.length > 0); }

  const long = splitCaptions([{ text: '第一个分句有十个汉字，第二个分句也有十个汉字，第三个分句还是十个汉字。', en: 'Three short clauses.', start: 0, end: 6 }], [1920, 1080]);
  assert.equal(long.length, 3);
  assert.deepEqual(long.map(p => p.en), ['Three', 'short', 'clauses.']);
});

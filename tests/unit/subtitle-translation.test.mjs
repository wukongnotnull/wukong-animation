import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { readSubtitleTranslations, translateCaptions, SUBTITLE_TRANSLATIONS } from '../../plugin/engine/core/subtitle-srt.mjs';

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

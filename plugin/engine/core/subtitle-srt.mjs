import fs from 'node:fs';
import path from 'node:path';

export const SUBTITLE_TRANSLATIONS = 'subtitles.en.json';
const matchKey = text => String(text).replace(/[\p{P}\s]/gu, '');
const oneLine = text => String(text).split(/\s+/u).filter(Boolean).join(' ');

export function hasSubtitleTranslations(filmDir) {
  return fs.existsSync(path.join(filmDir, SUBTITLE_TRANSLATIONS));
}

/** 读 subtitles.en.json（中文句段 → 英文）。没有这个文件时返回 null，只出中文字幕。 */
export function readSubtitleTranslations(filmDir) {
  if (!hasSubtitleTranslations(filmDir)) return null;
  let data;
  try { data = JSON.parse(fs.readFileSync(path.join(filmDir, SUBTITLE_TRANSLATIONS), 'utf8')); }
  catch (error) { throw new Error(`${SUBTITLE_TRANSLATIONS} 不是有效的 JSON：${error.message}`); }
  if (!data || typeof data !== 'object' || Array.isArray(data) || Object.values(data).some(value => typeof value !== 'string')) {
    throw new Error(`${SUBTITLE_TRANSLATIONS} 应为「中文句段: 英文译文」的对象，值都是字符串`);
  }
  return new Map(Object.entries(data).map(([text, en]) => [matchKey(text), oneLine(en)]));
}

/** 给每个句段配上英文；缺译文时列出句段。 */
export function translateCaptions(captions, translations) {
  const missing = [...new Set(captions.filter(c => !translations.get(matchKey(c.text))).map(c => c.text))];
  if (missing.length) throw new Error(`${SUBTITLE_TRANSLATIONS} 缺少这些句段的英文译文：\n  ${missing.join('\n  ')}`);
  return captions.map(c => ({ ...c, en: translations.get(matchKey(c.text)) }));
}

const WIDE = /[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/u;
const SKIPPED = /[\p{P}\s]/u;
// 汉字等全角字计 1，字母数字等半角字计 0.5，标点和空白不计。
const chineseWidth = text => [...text].reduce((n, ch) => n + (SKIPPED.test(ch) ? 0 : WIDE.test(ch) ? 1 : 0.5), 0);
const englishWidth = text => text.trim().length;

function limits([width, height]) {
  return width > height ? { zh: 18, en: 45 } : width < height ? { zh: 12, en: 28 } : { zh: 14, en: 34 };
}

// 不可再切的最小单位：一个中文词（助词跟着前一个词），或一串连在一起的字母数字（含其中的 . , % 等）。标点和空白跟在前一个单位后面。
const SEGMENTER = new Intl.Segmenter('zh', { granularity: 'word' });
const PARTICLE = /^[了的地得着过吗呢吧啊呀们]$/u;
function chineseAtoms(text) {
  const atoms = [];
  let prefix = '';
  for (const { segment } of SEGMENTER.segment(text)) {
    const tail = atoms.length ? [...atoms.at(-1)].at(-1) : '', head = [...segment][0];
    const skipped = chineseWidth(segment) === 0;
    const joinsRun = !WIDE.test(head) && !WIDE.test(tail) && (!SKIPPED.test(tail) || /[.,%:+\-\/']/.test(tail));
    if (!atoms.length && skipped) prefix += segment;
    else if (atoms.length && (skipped || PARTICLE.test(segment) || joinsRun)) atoms[atoms.length - 1] += segment;
    else { atoms.push(prefix + segment); prefix = ''; }
  }
  return atoms;
}

/** 把一组单位均分成 parts 段，每段至少一个单位，各段宽度尽量接近。 */
function even(atoms, parts, width, join) {
  const total = atoms.reduce((n, atom) => n + width(atom), 0), out = [];
  let current = [], used = 0;
  atoms.forEach((atom, i) => {
    const remaining = parts - out.length, left = atoms.length - i;
    const target = total * (out.length + 1) / parts;
    if (current.length && remaining > 1 && (left <= remaining - 1 || used + width(atom) / 2 > target)) { out.push(join(current)); current = []; }
    current.push(atom); used += width(atom);
  });
  out.push(join(current));
  return out;
}

function greedy(units, limit, width, join, breakUnit) {
  const pieces = [];
  let current = [];
  for (const unit of units.flatMap(unit => width(unit) > limit ? breakUnit(unit) : [unit])) {
    if (current.length && width(join([...current, unit])) > limit) { pieces.push(join(current)); current = []; }
    current.push(unit);
  }
  if (current.length) pieces.push(join(current));
  return pieces;
}

/** 条数不够时，把最宽的一条从中间再切开，直到凑够 parts 条或切不动为止。 */
function refine(pieces, parts, width, atomsOf, join) {
  pieces = [...pieces];
  while (pieces.length < parts) {
    const order = pieces.map((_, i) => i).sort((a, b) => width(pieces[b]) - width(pieces[a]));
    const i = order.find(index => atomsOf(pieces[index]).length > 1);
    if (i === undefined) break;
    pieces.splice(i, 1, ...even(atomsOf(pieces[i]), 2, width, join));
  }
  return pieces;
}

const joinChinese = atoms => atoms.join('');
const joinEnglish = words => words.join(' ');
const words = text => text.split(/\s+/u).filter(Boolean);

function chinesePieces(text, limit) {
  const clauses = text.match(/[^。！？；，、：,!?;:]*[。！？；，、：,!?;:\s]*/gu).filter(Boolean)
    .reduce((list, clause) => { if (list.length && chineseWidth(clause) === 0) list[list.length - 1] += clause; else list.push(clause); return list; }, []);
  const breakClause = clause => { const atoms = chineseAtoms(clause); return even(atoms, Math.min(atoms.length, Math.ceil(chineseWidth(clause) / limit)), chineseWidth, joinChinese); };
  return greedy(clauses, limit, chineseWidth, joinChinese, breakClause);
}

/**
 * 太长的句段拆成多条字幕，每条能在画面宽度内一行显示。有英文时中英拆成相同条数。
 * 各条按中文字数比例分配原句段的起止时间（估算）。
 */
export function splitCaptions(captions, size) {
  const limit = limits(size);
  return captions.flatMap(caption => {
    const text = caption.text.split(/\r\n?|\n/u).map(line => line.trim()).filter(Boolean).join(' ');
    const english = typeof caption.en === 'string' ? oneLine(caption.en) : null;
    if (chineseWidth(text) <= limit.zh && (english === null || englishWidth(english) <= limit.en)) return [caption];
    let zh = chinesePieces(text, limit.zh);
    let en = english === null ? null : greedy(words(english), limit.en, englishWidth, joinEnglish, word => [word]);
    if (en) {
      const parts = Math.min(Math.max(zh.length, en.length), words(english).length, chineseAtoms(text).length);
      zh = refine(zh, parts, chineseWidth, chineseAtoms, joinChinese);
      en = refine(en, parts, englishWidth, words, joinEnglish);
      if (zh.length > parts) zh = even(chineseAtoms(text), parts, chineseWidth, joinChinese);
      if (en.length > parts) en = even(words(english), parts, englishWidth, joinEnglish);
      // 英文各条长度尽量接近，避免最后一条只剩一个词；均分后有超长的才保留贪心结果。
      const balanced = even(words(english), parts, englishWidth, joinEnglish);
      if (balanced.every(piece => englishWidth(piece) <= limit.en)) en = balanced;
    }
    const total = zh.reduce((n, piece) => n + chineseWidth(piece), 0) || 1;
    let used = 0;
    return zh.map((piece, i) => {
      const start = caption.start + (caption.end - caption.start) * used / total;
      used += chineseWidth(piece);
      const end = i === zh.length - 1 ? caption.end : caption.start + (caption.end - caption.start) * used / total;
      return { ...caption, text: piece, ...(en ? { en: en[i] } : {}), start, end };
    });
  });
}

export function hasSubtitleVoice(audio = {}) {
  return audio.voice_source !== 'none' && Boolean(audio.voices?.length);
}

function srtTimestamp(ms) {
  const hours = Math.floor(ms / 3_600_000);
  const minutes = Math.floor(ms / 60_000) % 60;
  const seconds = Math.floor(ms / 1000) % 60;
  const clock = [hours, minutes, seconds].map(n => String(n).padStart(2, '0')).join(':');
  return `${clock},${String(ms % 1000).padStart(3, '0')}`;
}

export function buildSubtitleSrt(captions, duration, { english = false } = {}) {
  // SRT 只支持毫秒。片尾不足一毫秒时向下取整，避免字幕超出影片时间线。
  const limit = Math.floor(duration * 1000 + 1e-6);
  const events = captions.flatMap(({ text, en, start, end }) => {
    const from = Math.round(start * 1000), to = Math.min(limit, Math.round(end * 1000));
    // 中文 SRT 正文不带标点；剪映字幕也从这份 SRT 导入。时间码里的逗号保留。每条字幕只占一行。
    // 字母数字之间的标点（6.3、GPT-6、1,000）是词的一部分，保留。
    const chinese = text.split(/\r\n?|\n/u).map(line => line.replace(/\p{P}/gu, (mark, at) => /[A-Za-z0-9]/.test(line[at - 1] || '') && /[A-Za-z0-9]/.test(line[at + 1] || '') ? mark : '').trim()).filter(Boolean).join(' ');
    const cue = english && chinese ? oneLine(en) : chinese;
    if (to <= from || !cue) return [];
    const entry = { text: cue };
    return [{ at: from, entry, enters: true }, { at: to, entry, enters: false }];
  }).sort((a, b) => a.at - b.at);

  const blocks = [], active = new Set();
  let previous = 0;
  for (const { at, entry, enters } of events) {
    // 交叠句段在重叠时合为同一文本片段的同一行，保留各句的显示起止。
    if (at > previous && active.size) {
      blocks.push(`${blocks.length + 1}\n${srtTimestamp(previous)} --> ${srtTimestamp(at)}\n${[...active].map(cue => cue.text).join(' ')}\n`);
    }
    if (enters) active.add(entry);
    else active.delete(entry);
    previous = at;
  }
  return blocks.join('\n');
}

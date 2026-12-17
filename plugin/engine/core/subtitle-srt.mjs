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
    const chinese = text.split(/\r\n?|\n/u).map(line => line.replace(/\p{P}/gu, '').trim()).filter(Boolean).join(' ');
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

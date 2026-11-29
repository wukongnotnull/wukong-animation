// 第 5 道制作配乐：合成或检测配乐、保存节奏标注、生成试听副本，并为签批和镜头提供节拍同步点。
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import * as synth from './synth.mjs';
import { duckFile } from './duck.mjs';
import { beatGrid, musicCues, detectGrid, validateMusicGrid } from './music-beats.mjs';
import { run, probeDuration } from '../core/ffmpeg.mjs';
import { digest, fileDigest, readJson, atomicJson } from '../core/evidence.mjs';
import { reviewFile } from '../core/layout.mjs';
import { assertActiveProduction, hasNoMusic, PRODUCTION_ROLES } from '../core/state.mjs';

export const MUSIC_RECORD = '.wka/music-beats.json';
export const DEFAULT_MUSIC_FILE = 'audio/music/配乐.wav';
export const MUSIC_REVIEW = { audio: '配乐.m4a', trial: '人声配乐试听.m4a', notes: '节奏标注.md' };
const DETECT_RATE = 11025;
const DEFAULT_SYNTH_SECONDS = 30;
/** 客户配乐与镜头总时长允许的误差（秒）。 */
export const MUSIC_FIT_TOLERANCE = 0.5;

const readFilm = dir => readJson(path.join(dir, 'film.json'), {});
const readDecisions = dir => readJson(path.join(dir, '.wka/decisions.json'), {});

/** film.json 的 audio.music；source 为 user / synth / none。 */
export function musicConfig(film) {
  const music = film?.audio?.music;
  if (!music || music.source === 'none') return null;
  if (!['user', 'synth'].includes(music.source)) throw new Error(`audio.music.source 应为 user、synth 或 none：${music.source}`);
  if (music.source === 'user' && !music.file) throw new Error('客户配乐需要 audio.music.file');
  if (music.source === 'synth' && !music.build) throw new Error('合成配乐需要配乐脚本 audio.music.build');
  return { gain: 0, duck: true, ...music, file: music.file || DEFAULT_MUSIC_FILE };
}

export function musicApplicable(dir) {
  const film = readFilm(dir);
  return !hasNoMusic(film, readDecisions(dir)) && !!film.audio?.music;
}

function sourceIdentity(dir, music) {
  const file = path.resolve(dir, music.file);
  if (!fs.existsSync(file)) return null;
  return { file: music.file, sha256: fileDigest(file), duration: +probeDuration(file).toFixed(3) };
}

/** 节奏标注签名：音源与节奏内容，不含音量。 */
const signatureOf = map => digest({ source: map.source, bpm: map.bpm, meter: map.meter, offset: map.offset, tempo: map.tempo || null, beats: map.beats, bars: map.bars, sections: map.sections, hits: map.hits, hasVocals: !!map.hasVocals });

/** @returns {{applicable:boolean, status:string, map:object|null, issues:string[], signature:string|null}} */
export function musicStatus(dir) {
  dir = path.resolve(dir);
  const film = readFilm(dir);
  if (hasNoMusic(film, readDecisions(dir)) || !film.audio?.music) return { applicable: false, status: 'none', map: null, issues: [], signature: null };
  const music = musicConfig(film), map = readJson(path.join(dir, MUSIC_RECORD)), current = sourceIdentity(dir, music), issues = [];
  if (!current) issues.push(`找不到配乐文件 ${music.file}，请提供客户配乐或运行 wka music`);
  if (!map) { issues.push('还没有节奏标注，请运行 wka music'); return { applicable: true, status: 'missing', map: null, issues, signature: null }; }
  if (current && (map.source?.sha256 !== current.sha256 || map.source?.file !== current.file)) {
    issues.push('配乐文件已变化，请重新运行 wka music 并确认节奏标注');
    return { applicable: true, status: 'stale', map, issues, signature: null };
  }
  if (map.status !== 'confirmed') issues.push('节奏标注尚未确认，请核对后用 wka music --import <文件> --confirm "<用户确认说明>" 确认');
  return { applicable: true, status: map.status, map, issues, signature: signatureOf(map) };
}

/** 镜头可用的节拍同步点；未确认或已过期时为空，并给出原因。 */
export function musicTimelineCues(dir) {
  const status = musicStatus(dir);
  if (!status.applicable) return { cues: {}, unavailable: null };
  if (status.status !== 'confirmed') return { cues: {}, unavailable: status.issues.join('；') };
  return { cues: musicCues(status.map), unavailable: null };
}

/** 签批用：第 5 道要求已确认；之后各道要求与第 5 道签批的节奏标注一致。 */
export function requireMusicReview(dir, { requireApproval = false } = {}) {
  const progress = assertActiveProduction(dir), status = musicStatus(dir);
  if (!status.applicable) return status;
  if (status.issues.length) throw new Error(status.issues.join('；'));
  if (requireApproval && progress.approved?.music?.signature !== status.signature) throw new Error('配乐或节奏标注在第 5 道签批后有变化，请先重新签批制作配乐');
  return status;
}

function decodeMono(file) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', file, '-ac', '1', '-ar', String(DETECT_RATE), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error(`无法读取配乐：${String(r.stderr).slice(-300)}`);
  const bytes = r.stdout;
  return new Float32Array(bytes.buffer, bytes.byteOffset, Math.floor(bytes.length / 4));
}

function voiceEnd(dir, film) {
  if (film.audio?.voice_source === 'none') return 0;
  return Math.max(0, ...(film.audio?.voices || []).filter(v => v.file && Number.isFinite(v.at)).map(v => {
    const file = path.resolve(dir, v.file);
    return fs.existsSync(file) ? v.at + probeDuration(file) : 0;
  }));
}

function buildMap({ source, origin, status, grid, hasVocals, confirmation = null }) {
  const errors = validateMusicGrid(grid, source.duration);
  if (errors.length) throw new Error(`节奏声明无效：${errors.join('；')}`);
  const meter = grid.meter || [4, 4], offset = grid.offset ?? 0;
  const { beats, bars } = beatGrid({ bpm: grid.bpm, meter, offset, duration: source.duration, tempo: grid.tempo });
  return { version: 1, source, origin, status, bpm: grid.bpm ?? grid.tempo?.[0]?.bpm, meter, offset, ...(grid.tempo?.length ? { tempo: grid.tempo } : {}),
    duration: source.duration, beats, bars, sections: grid.sections || [], hits: grid.hits || [], hasVocals: !!hasVocals,
    ...(confirmation ? { confirmation, confirmedAt: new Date().toISOString() } : {}) };
}

async function runMusicScript(ctx, music, out, log) {
  const mod = await import(pathToFileURL(path.join(ctx.filmDir, music.build)).href + `?v=${Date.now()}`);
  const duration = music.duration || voiceEnd(ctx.filmDir, ctx.film) || DEFAULT_SYNTH_SECONDS;
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const result = await mod.default({ synth, out, duration, voices: ctx.film.audio?.voices || [], log });
  if (!fs.existsSync(out)) throw new Error(`配乐脚本没有写出 ${path.relative(ctx.filmDir, out)}`);
  if (!result?.grid) throw new Error('配乐脚本需要返回 { grid: { bpm, meter, offset, sections, hits } }');
  return result.grid;
}

function writeNotes(dir, map) {
  const lines = [`# 节奏标注`, '', `- 来源：${map.source.file}（${map.origin === 'synth' ? '导演合成，按乐谱生成' : map.origin === 'detected' ? '本地自动检测' : '人工修正'}）`,
    `- 状态：${map.status === 'confirmed' ? '已确认' : '待确认'}${map.confirmation ? `（${map.confirmation}）` : ''}`,
    `- 速度：${map.tempo ? map.tempo.map(t => `${t.from}s 起 ${t.bpm} BPM`).join('，') : `${map.bpm} BPM`}，拍号 ${map.meter.join('/')}，首个强拍 ${map.offset}s`,
    `- 时长 ${map.duration}s，${map.beats.length} 拍，${map.bars.length} 小节${map.hasVocals ? '；含演唱' : ''}`, '',
    '镜头用 `beat:N`、`bar:N`、`section:名`、`hit:名` 引用。', '', '## 段落', '', '| 同步点 | 起 | 止 |', '|---|---|---|',
    ...map.sections.map(s => `| \`section:${s.name}\` | ${s.start}s | ${s.end}s |`), '', '## 重音点', '', '| 同步点 | 时间 |', '|---|---|',
    ...map.hits.map(h => `| \`hit:${h.name}\` | ${h.at}s |`), '', '## 小节', '', '| 同步点 | 时间 |', '|---|---|', ...map.bars.map((t, i) => `| \`bar:${i + 1}\` | ${t}s |`), ''];
  const file = reviewFile(dir, MUSIC_REVIEW.notes, { ensure: true });
  fs.writeFileSync(file, lines.join('\n'));
  return file;
}

/** 试听副本；有人声时另出按人声闪避的人声配乐试听（不含音效）。 */
async function writeListening(dir, film, music, log) {
  const src = path.resolve(dir, music.file), outputs = [];
  const audioOut = reviewFile(dir, MUSIC_REVIEW.audio, { ensure: true });
  await run(['-i', src, '-c:a', 'aac', '-b:a', '192k', audioOut]); outputs.push(audioOut);
  const voices = film.audio?.voice_source === 'none' ? [] : (film.audio?.voices || []).filter(v => v.file && Number.isFinite(v.at) && fs.existsSync(path.resolve(dir, v.file)));
  const trial = reviewFile(dir, MUSIC_REVIEW.trial);
  if (!voices.length) { fs.rmSync(trial, { force: true }); return outputs; }
  const intervals = voices.map(v => [v.at, v.at + probeDuration(path.resolve(dir, v.file))]);
  const ducked = music.duck === false ? src : duckFile(src, path.join(dir, '.cache', 'music-ducked.wav'), intervals);
  const inputs = [ducked, ...voices.map(v => path.resolve(dir, v.file))];
  const chains = inputs.map((_, i) => { const ms = i ? Math.round(voices[i - 1].at * 1000) : 0; return `[${i}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay=${ms}|${ms},volume=${i ? 2 : music.gain || 0}dB[a${i}]`; });
  await run([...inputs.flatMap(f => ['-i', f]), '-filter_complex', `${chains.join(';')};${inputs.map((_, i) => `[a${i}]`).join('')}amix=inputs=${inputs.length}:normalize=0:duration=longest[out]`, '-map', '[out]', '-c:a', 'aac', '-b:a', '192k', trial]);
  outputs.push(trial); log(`  ✓ 人声配乐试听（按人声闪避，不含音效）：${trial}`);
  return outputs;
}

/** wka music：合成配乐按乐谱确认；客户配乐检测后待确认。 */
export async function makeMusic(ctx, { log = console.log } = {}) {
  const dir = ctx.filmDir, music = musicConfig(ctx.film);
  if (!music) throw new Error('本片不要配乐（audio.music 为 none 或未配置），第 5 道不适用');
  let map;
  if (music.source === 'synth') {
    const grid = await runMusicScript(ctx, music, path.resolve(dir, music.file), log);
    map = buildMap({ source: sourceIdentity(dir, music), origin: 'synth', status: 'confirmed', grid, hasVocals: music.has_vocals, confirmation: '合成配乐按乐谱生成节奏标注' });
  } else {
    const source = sourceIdentity(dir, music);
    if (!source) throw new Error(`找不到客户配乐 ${music.file}`);
    const detected = detectGrid(decodeMono(path.resolve(dir, music.file)), DETECT_RATE);
    log(`  检测到 ${detected.bpm} BPM，首个强拍 ${detected.offset}s（置信度 ${detected.confidence}）`);
    map = buildMap({ source, origin: 'detected', status: 'detected', grid: detected, hasVocals: music.has_vocals });
  }
  atomicJson(path.join(dir, MUSIC_RECORD), map);
  const outputs = [writeNotes(dir, map), ...await writeListening(dir, ctx.film, music, log)];
  log(map.status === 'confirmed' ? `  ✓ 节奏标注已确认（${map.beats.length} 拍）` : '  · 节奏标注待确认：补段落和重音点后用 wka music --import <文件> --confirm "<用户确认说明>"');
  return { map, outputs };
}

/** 导入人工修正：可覆盖速度、拍号、首个强拍或分段速度，替换段落与重音点。 */
export async function importMusic(ctx, input, { confirmation, log = console.log } = {}) {
  if (!confirmation?.trim()) throw new Error('导入节奏标注需要 --confirm "<用户确认说明>"');
  const dir = ctx.filmDir, music = musicConfig(ctx.film), saved = readJson(path.join(dir, MUSIC_RECORD));
  if (!music) throw new Error('本片不要配乐，第 5 道不适用');
  const source = sourceIdentity(dir, music);
  if (!saved || !source || saved.source?.sha256 !== source.sha256) throw new Error('配乐文件与节奏标注不一致，请先运行 wka music');
  const grid = { bpm: saved.bpm, meter: saved.meter, offset: saved.offset, tempo: saved.tempo, sections: saved.sections, hits: saved.hits, ...input };
  if (input.tempo === null) delete grid.tempo;
  const map = buildMap({ source, origin: input.bpm || input.offset !== undefined || input.tempo ? 'manual' : saved.origin, status: 'confirmed', grid, hasVocals: music.has_vocals, confirmation: confirmation.trim() });
  atomicJson(path.join(dir, MUSIC_RECORD), map);
  const outputs = [writeNotes(dir, map), ...await writeListening(dir, ctx.film, music, log)];
  log(`  ✓ 节奏标注已确认（${map.beats.length} 拍，${map.sections.length} 段，${map.hits.length} 个重音点）`);
  return { map, outputs };
}

/** 第 6 道签批：客户配乐与镜头总时长不一致时需要明确的处理方式。 */
export function checkMusicFit(dir, totalDuration) {
  const status = musicStatus(dir);
  if (!status.applicable || !status.map || readFilm(dir).audio?.music?.source !== 'user') return null;
  const gap = Math.abs(status.map.duration - totalDuration);
  if (gap <= MUSIC_FIT_TOLERANCE) return null;
  const fit = readDecisions(dir).musicFit;
  if (fit?.status === 'confirmed' && ['trim', 'fade', 'loop'].includes(fit.value)) return null;
  return `客户配乐 ${status.map.duration}s 与镜头总时长 ${totalDuration.toFixed(2)}s 相差 ${gap.toFixed(2)}s；请调整镜头时长，或由用户决定截短、淡出或循环，写入 decisions.json 的 musicFit`;
}

export const MUSIC_STEP = PRODUCTION_ROLES.music;

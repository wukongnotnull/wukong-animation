// 第 6 道「预览局部分镜」：渲染选定镜头，配上仅人声的声轨，写出样片、检查结果和生成记录。
import fs from 'node:fs';
import path from 'node:path';
import { render, shotHashes } from './job.mjs';
import { loadFilm } from './film-context.mjs';
import { run, probeAudioDuration } from './ffmpeg.mjs';
import { runStage } from './operations.mjs';
import { digest, fileDigest, atomicJson } from './evidence.mjs';
import { assertVideo } from './timing.mjs';
import { ensureDir } from './paths.mjs';
import { LOCAL_STORYBOARD_DIR, LOCAL_STORYBOARD_CHECK, LOCAL_STORYBOARD_RECORD, localStoryboardFile } from './local-storyboard.mjs';

/** 音轨短于整镜超过这个秒数，算人声被截断。 */
const AUDIO_TOLERANCE = 0.05;

/** 用户录音按全片起点混成一条仅人声的声轨；无人声时返回 null。不含配乐、音效和环境声。 */
async function voiceOnlyTrack(ctx, log) {
  const audio = ctx.film.audio || {};
  const voices = audio.voice_source === 'none' ? [] : (audio.voices || []).filter(v => v.file && Number.isFinite(v.at));
  if (!voices.length) return null;
  const inputs = voices.map(v => path.resolve(ctx.filmDir, v.file));
  for (const file of inputs) if (!fs.existsSync(file)) throw new Error(`找不到人声录音：${path.relative(ctx.filmDir, file)}`);
  const out = path.join(ctx.filmDir, '.cache', 'voice-only.wav');
  const signature = digest({ voices: voices.map((v, i) => [fileDigest(inputs[i]), v.at]), duration: ctx.totalDuration });
  return runStage(ctx.filmDir, { stage: 'voice-only', aspect: ctx.variant.aspect, signature, log,
    run: async () => {
      ensureDir(path.dirname(out));
      const chains = voices.map((v, i) => {
        const ms = Math.round(v.at * 1000);
        return `[${i}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay=${ms}|${ms}[a${i}]`;
      });
      const filter = `${chains.join(';')};${voices.map((_, i) => `[a${i}]`).join('')}amix=inputs=${voices.length}:normalize=0,apad,atrim=0:${ctx.totalDuration}[out]`;
      await run([...inputs.flatMap(file => ['-i', file]), '-filter_complex', filter, '-map', '[out]', '-ar', '48000', '-c:a', 'pcm_s16le', out]);
      log('  ✓ 仅人声声轨已准备（不含配乐、音效和环境声）');
      return { value: out, outputs: [out] };
    },
    validate: file => fs.existsSync(file),
  });
}

/** 与该镜重叠的人声区间。 */
function voiceInShot(ctx, segment) {
  const end = segment.start + segment.duration;
  return (ctx.film.cues ? (ctx.film.audio?.voices || []) : []).some((v, i) => {
    const cue = ctx.film.cues[v.cue || `vo${i + 1}`];
    return Array.isArray(cue) && cue[0] < end && cue[1] > segment.start;
  });
}

/** 一镜样片：视频片段配上人声区间；无人声时直接复制视频。 */
async function writeShot(job, segment, voice, out) {
  const part = out.replace(/\.mp4$/, '.part.mp4');
  try {
    await run(voice ? ['-i', segment.file, '-ss', String(segment.start), '-i', voice,
      '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-af', 'apad', '-t', String(segment.duration), '-threads', '2', part]
      : ['-i', segment.file, '-c', 'copy', part]);
    fs.renameSync(part, out);
  } finally { fs.rmSync(part, { force: true }); }
}

function checkShot(job, ctx, segment, file, voice) {
  const errors = [], frames = job.shots.find(s => s.id === segment.id).frames;
  try { assertVideo(file, { fps: job.fps, frames }, { cacheDir: job.variant.cacheDir, fresh: true }); }
  catch (e) { errors.push(`${segment.id}：${e.message}`); }
  const expectsVoice = !!voice && voiceInShot(ctx, segment);
  const audioDuration = voice ? probeAudioDuration(file) : 0;
  if (voice && audioDuration + AUDIO_TOLERANCE < segment.duration) errors.push(`${segment.id}：人声音轨 ${audioDuration.toFixed(2)}s 短于整镜 ${segment.duration.toFixed(2)}s`);
  return { id: segment.id, file: path.relative(ctx.filmDir, file).split(path.sep).join('/'), frames, voice: expectsVoice, audioDuration: +audioDuration.toFixed(3), errors };
}

/** 删掉目录里不属于本次镜号的旧样片，整组替换。 */
function clearOldShots(dir, keep) {
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) if (name.endsWith('.mp4') && !keep.has(name)) fs.rmSync(path.join(dir, name), { force: true });
}

export async function previewLocalStoryboard(filmDir, { only, proxy = true, log = console.log } = {}) {
  if (!Array.isArray(only) || !only.length) throw new Error('预览局部分镜需要用 --only 指定镜号，例如 --only s01,s03');
  const { job, segments } = await render(filmDir, { proxy, selected: only, daily: true, segmentsOnly: true, log });
  const ctx = loadFilm(filmDir);
  const voice = await voiceOnlyTrack(ctx, log);
  if (!voice) log('  · 本片没有人声，局部分镜样片为无声');
  const directory = path.join(ctx.filmDir, LOCAL_STORYBOARD_DIR);
  ensureDir(directory);
  clearOldShots(directory, new Set(segments.map(s => `${s.id}.mp4`)));
  const hashes = shotHashes(filmDir), shots = [];
  for (const segment of segments) {
    const out = path.join(ctx.filmDir, localStoryboardFile(segment.id));
    await writeShot(job, segment, voice, out);
    shots.push(checkShot(job, ctx, segment, out, voice));
    log(`局部分镜 ${segment.id}：${out}`);
  }
  const errors = shots.flatMap(s => s.errors);
  atomicJson(path.join(ctx.filmDir, LOCAL_STORYBOARD_CHECK), { version: 1, ok: !errors.length, proxy, errors, shots });
  atomicJson(path.join(ctx.filmDir, LOCAL_STORYBOARD_RECORD), { version: 1, proxy, at: new Date().toISOString(),
    shots: shots.map(s => ({ id: s.id, file: s.file, hash: hashes[s.id] })) });
  log(errors.length ? `  ✗ 局部分镜检查未通过：${errors.join('；')}` : `  ✓ 局部分镜检查通过（${shots.length} 镜）`);
  log('  请在工作台第 6 道审阅样片；配乐、音效与完整混音在第 7 道制作小样中完成');
  return { ok: !errors.length, shots, check: path.join(ctx.filmDir, LOCAL_STORYBOARD_CHECK) };
}

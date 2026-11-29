// 第 7 道预览局部分镜：真实 CLI 生成仅人声样片、替换整组、检查结果与签批过期拦截。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { initializeProduction, readProgress } from '../../plugin/engine/core/state.mjs';
import { check } from '../../plugin/engine/pipelines/browser/index.mjs';
import { confirmFixtureVoices } from '../helpers/production.mjs';
import { initReviewRepo } from '../helpers/review-repo.mjs';

const WKA = fileURLToPath(new URL('../../plugin/engine/bin/wka.mjs', import.meta.url));
const opts = { skip: (await check()).ok ? false : 'browser 管线依赖未安装（运行 wka setup）' };
const wka = (...args) => spawnSync(process.execPath, [WKA, ...args], { encoding: 'utf8', env: { ...process.env, WKA_NO_FONT_DOWNLOAD: '1', WKA_WORKERS: '2' } });
const ok = r => assert.equal(r.status, 0, r.stdout + r.stderr);
const SHOT = color => `wk.shot({ render(ctx, t, s) { ctx.fillStyle = '${color}'; ctx.fillRect(0, 0, s.W, s.H); } });\n`;
const tone = (file, freq, sec) => ok(spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', `sine=frequency=${freq}:sample_rate=48000`, '-t', String(sec), '-ac', '2', file]));
const probe = (file, entries) => spawnSync('ffprobe', ['-v', 'error', '-show_entries', entries, '-of', 'default=nw=1:nk=1', file], { encoding: 'utf8' }).stdout.trim();
/** 指定区间内的最大电平（dB）；没有音轨时为 null。 */
function maxVolume(file, start = 0, duration = 10) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-ss', String(start), '-t', String(duration), '-i', file, '-map', '0:a:0', '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' });
  const m = r.stderr.match(/max_volume: (-?[\d.]+|-inf) dB/);
  return m ? (m[1] === '-inf' ? -Infinity : Number(m[1])) : null;
}

/** 三镜各 1 秒；人声在 s01 内（0.2s 起，0.5s 长）；另有一条贯穿全片的配乐轨。 */
function makeFilm(t, { voice = true } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-local-storyboard-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  initializeProduction(dir);
  fs.mkdirSync(path.join(dir, 'shots')); fs.mkdirSync(path.join(dir, 'audio'));
  ['#F2EDE3', '#333333', '#AA3322'].forEach((c, i) => fs.writeFileSync(path.join(dir, 'shots', `s0${i + 1}.js`), SHOT(c)));
  tone(path.join(dir, 'audio', 'music.wav'), 220, 3);
  if (voice) tone(path.join(dir, 'audio', 'vo1.wav'), 880, 0.5);
  const film = {
    title: '局部分镜', style: 'ink-wash', size: [1280, 720], fps: 24, seed: 1,
    shots: ['s01', 's02', 's03'].map((id, i) => ({ id, file: `shots/${id}.js`, duration: 1, size: ['全景', '中景', '近景'][i] })),
    audio: voice ? { voice_source: 'user', voices: [{ cue: 'vo1', text: '山不说话。', at: 0.2, file: 'audio/vo1.wav' }], tracks: [{ file: 'audio/music.wav' }] }
      : { voice_source: 'none', tracks: [{ file: 'audio/music.wav' }] },
    export: { formats: ['mp4'], name: 'out' },
  };
  fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify(film));
  fs.writeFileSync(path.join(dir, 'brief.md'), '# 简报'); fs.writeFileSync(path.join(dir, 'story.md'), '# 剧本'); fs.writeFileSync(path.join(dir, 'storyboard.md'), '# 分镜稿');
  if (voice) confirmFixtureVoices(dir);
  return dir;
}

test('局部分镜样片带人声，不混入配乐轨以外的音轨，并写出检查结果', opts, t => {
  const dir = makeFilm(t);
  ok(wka('storyboard-preview', dir, '--only', 's01,s02'));
  const s01 = path.join(dir, 'review/局部分镜/s01.mp4'), s02 = path.join(dir, 'review/局部分镜/s02.mp4');
  for (const file of [s01, s02]) {
    assert.equal(probe(file, 'stream=codec_type'), 'video\naudio');
    assert.equal(probe(file, 'stream=width').split('\n')[0], '960', '默认小样画质：长边 960');
    assert.equal(probe(file, 'stream=r_frame_rate').split('\n')[0], '15/1', '默认小样帧率');
  }
  assert.ok(maxVolume(s01, 0.3, 0.3) > -30, 's01 人声可闻');
  assert.ok(maxVolume(s02) < -60, 's02 没有人声，也不带配乐');
  assert.equal(fs.existsSync(path.join(dir, 'review/局部分镜/s03.mp4')), false);
  const report = JSON.parse(fs.readFileSync(path.join(dir, 'review/局部分镜/局部分镜检查.json'), 'utf8'));
  assert.equal(report.ok, true, JSON.stringify(report));
  assert.deepEqual(report.shots.map(s => [s.id, s.voice]), [['s01', true], ['s02', false]]);
  const record = JSON.parse(fs.readFileSync(path.join(dir, '.wka/local-storyboard.json'), 'utf8'));
  assert.deepEqual(record.shots.map(s => s.file), ['review/局部分镜/s01.mp4', 'review/局部分镜/s02.mp4']);
  assert.equal(record.proxy, true);
});

test('重新生成替换整组样片，必须指定镜号', opts, t => {
  const dir = makeFilm(t, { voice: false });
  const missing = wka('storyboard-preview', dir);
  assert.notEqual(missing.status, 0); assert.match(missing.stderr, /--only/);
  ok(wka('storyboard-preview', dir, '--only', 's01,s02'));
  ok(wka('storyboard-preview', dir, '--only', 's03'));
  assert.deepEqual(fs.readdirSync(path.join(dir, 'review/局部分镜')).sort(), ['s03.mp4', '局部分镜检查.json']);
  assert.equal(probe(path.join(dir, 'review/局部分镜/s03.mp4'), 'stream=codec_type'), 'video', '无人声时出无声样片');
});

test('签批第 7 道需要当前样片；镜头改动后拦截，通过后进入制作小样', opts, t => {
  const dir = makeFilm(t, { voice: false }); initReviewRepo(dir);
  ok(spawnSync('git', ['add', '.'], { cwd: dir })); ok(spawnSync('git', ['commit', '-qm', 'inputs'], { cwd: dir }));
  const early = wka('signoff', dir, '局部分镜通过', '--step', '7');
  assert.notEqual(early.status, 0); assert.match(early.stderr, /storyboard-preview/);
  ok(wka('storyboard-preview', dir, '--only', 's01,s03'));
  fs.writeFileSync(path.join(dir, 'shots/s03.js'), SHOT('#0000FF'));
  const stale = wka('signoff', dir, '局部分镜通过', '--step', '7');
  assert.notEqual(stale.status, 0); assert.match(stale.stderr, /s03.*改动/);
  ok(wka('storyboard-preview', dir, '--only', 's01,s03'));
  ok(wka('signoff', dir, '局部分镜通过', '--step', '7'));
  const progress = readProgress(dir);
  assert.equal(progress.step, 8);
  assert.equal(progress.history.at(-1).gate, '⑥局部分镜');
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'review/交付/delivery-manifest.json'), 'utf8'));
  assert.deepEqual(manifest.generated.map(g => g.path).sort(), ['review/局部分镜/s01.mp4', 'review/局部分镜/s03.mp4', 'review/局部分镜/局部分镜检查.json']);
});

test('已批准的配乐进入局部分镜样片，配乐轨以外的音轨仍不混入', opts, t => {
  const dir = makeFilm(t, { voice: false });
  const film = JSON.parse(fs.readFileSync(path.join(dir, 'film.json'), 'utf8'));
  fs.writeFileSync(path.join(dir, 'audio/music.mjs'), `export default async ({ synth, out, duration }) => {
  const buf = synth.buffer(duration);
  for (let t = 0; t < duration; t += 0.5) synth.knock(buf, { at: t, gain: 0.8 });
  synth.writeWav(buf, out);
  return { grid: { bpm: 120, meter: [4, 4], offset: 0 } };
};
`);
  fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify({ ...film, audio: { ...film.audio, music: { source: 'synth', build: 'audio/music.mjs', duration: 3 } } }));
  ok(wka('music', dir));
  ok(wka('storyboard-preview', dir, '--only', 's02'));
  const s02 = path.join(dir, 'review/局部分镜/s02.mp4');
  assert.equal(probe(s02, 'stream=codec_type'), 'video\naudio');
  assert.ok(maxVolume(s02) > -40, '无人声的镜头也带配乐');
});

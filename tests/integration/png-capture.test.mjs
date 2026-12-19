// WKA_CAPTURE_PNG_DIR 无损真值捕获（issue #198 码率标定的测量仪器）：
// JPEG 路径逐帧追加 PNG 写盘，帧数与视频一致、PNG 可解码；不设环境变量时零影响。
import { initializeProduction } from '../../plugin/engine/core/state.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { check } from '../../plugin/engine/pipelines/browser/index.mjs';
import { inspectVideo } from '../../plugin/engine/core/timing.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const WKA = path.join(ROOT, 'plugin/engine/bin/wka.mjs');
const ready = (await check()).ok;
const opts = { skip: ready ? false : 'browser 管线依赖未安装（运行 wka setup）', timeout: 120_000 };

const SHOT = (body) => `wk.shot({ render(ctx, t, s) { ctx.fillStyle = '#F2EDE3'; ctx.fillRect(0, 0, s.W, s.H); ${body} } });\n`;

function makeFilm(shots, { fps = 10 } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-capture-it-'));
  initializeProduction(dir);
  fs.mkdirSync(path.join(dir, 'shots'));
  for (const [id, src] of Object.entries(shots)) fs.writeFileSync(path.join(dir, 'shots', `${id}.js`), src);
  const film = {
    title: 'capture-it', style: 'ink-wash', size: [320, 180], fps, seed: 1,
    shots: Object.keys(shots).map((id) => ({ id, file: `shots/${id}.js`, duration: 1 })),
  };
  fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify(film));
  return dir;
}

const wka = (env, ...args) => spawnSync(process.execPath, [WKA, ...args], {
  encoding: 'utf8',
  env: { ...process.env, WKA_NO_FONT_DOWNLOAD: '1', WKA_WORKERS: '2', ...env },
});

function captureFrames(dir, shotId) {
  const shotDir = path.join(dir, shotId);
  return fs.existsSync(shotDir) ? fs.readdirSync(shotDir).filter((f) => f.endsWith('.png')).sort() : [];
}

test('WKA_CAPTURE_PNG_DIR 捕获：帧数与视频一致，PNG 可解码且内容非纯色', opts, (t) => {
  const dir = makeFilm({
    s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect((t/s.T)*s.W*0.8,40,30,30);"),
  }, { fps: 10 });
  const capture = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-capture-out-'));
  t.after(() => { fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(capture, { recursive: true, force: true }); });

  const r = wka({ WKA_CAPTURE_PNG_DIR: capture, WKA_WEBCODECS: '0' }, 'render', dir, '--proxy');
  assert.equal(r.status, 0, r.stderr);

  const frames = captureFrames(capture, 's01');
  assert.equal(frames.length, 10, `1 秒 10fps 应捕获 10 帧，实际 ${frames.length}`);

  // 视频管线照常产出（捕获是旁路，不替代视频）
  const seg = path.join(dir, '.cache', '16x9', 'segments');
  const segs = fs.readdirSync(seg).filter((f) => f.endsWith('.mp4'));
  assert.equal(segs.length, 1, '视频分段应照常产生');
  const probe = inspectVideo(path.join(seg, segs[0]), { fps: 10, frames: 10 });
  assert.equal(probe.ok, true, probe.errors.join('；'));

  // PNG 可解码： ffmpeg 能读出尺寸；内容非纯色（有移动的方块）
  const first = path.join(capture, 's01', frames[0]);
  assert.deepEqual(fs.readFileSync(first).subarray(1, 4).toString(), 'PNG', '应为 PNG 魔数');
  const probe2 = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', first], { encoding: 'utf8' });
  assert.equal(probe2.stdout.trim(), '320,180', `PNG 尺寸应与画布一致：${probe2.stdout} ${probe2.stderr}`);
  assert.ok(fs.statSync(first).size > 500, `PNG 不应是空文件（实际 ${fs.statSync(first).size}）`);
  // 首末帧内容应不同（方块在移动）——证明捕获的是逐帧真实画面而非重复空帧
  const last = path.join(capture, 's01', frames[frames.length - 1]);
  assert.notDeepEqual(fs.readFileSync(first), fs.readFileSync(last), '首末帧应不同（内容在动）');
});

test('未设 WKA_CAPTURE_PNG_DIR 时无捕获文件（零回归）', opts, (t) => {
  const dir = makeFilm({ s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect(20,20,30,30);") });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const capture = path.join(dir, 'capture-should-not-exist');
  const r = wka({}, 'render', dir, '--proxy');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(fs.existsSync(capture), false);
});

test('WebCodecs 默认路径同样捕获 pristine（测量仪器与编码器无关）', opts, (t) => {
  const dir = makeFilm({
    s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect((t/s.T)*s.W*0.8,40,30,30);"),
  }, { fps: 10 });
  const capture = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-capture-out-'));
  t.after(() => { fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(capture, { recursive: true, force: true }); });

  // 不设 WKA_WEBCODECS：proxy 默认走 WebCodecs——画布帧与编码器无关，捕获应照常
  const r = wka({ WKA_CAPTURE_PNG_DIR: capture }, 'render', dir, '--proxy');
  assert.equal(r.status, 0, r.stderr);
  const frames = captureFrames(capture, 's01');
  assert.equal(frames.length, 10, `WebCodecs 路径也应捕获 10 帧，实际 ${frames.length}`);
  const first = path.join(capture, 's01', frames[0]);
  assert.deepEqual(fs.readFileSync(first).subarray(1, 4).toString(), 'PNG');
});

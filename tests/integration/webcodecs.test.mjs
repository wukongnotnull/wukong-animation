// WebCodecs 原型端到端验证：opt-in 路径接入现有时间轴/concat 检查，默认路径零变化。
// 需要真实的 Chromium + ffmpeg（wka setup）；缺依赖时整组跳过。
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

function makeFilm(shots, extra = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-wc-it-'));
  initializeProduction(dir);
  fs.mkdirSync(path.join(dir, 'shots'));
  for (const [id, src] of Object.entries(shots)) fs.writeFileSync(path.join(dir, 'shots', `${id}.js`), src);
  const film = {
    title: 'wc-it', style: 'ink-wash', size: [320, 180], fps: 10, seed: 1,
    shots: Object.keys(shots).map((id) => ({ id, file: `shots/${id}.js`, duration: 1 })),
    ...extra,
  };
  fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify(film));
  return dir;
}

const wka = (env, ...args) => spawnSync(process.execPath, [WKA, ...args], {
  encoding: 'utf8',
  env: { ...process.env, WKA_NO_FONT_DOWNLOAD: '1', WKA_WORKERS: '2', ...env },
});

function segmentFiles(dir) {
  const seg = path.join(dir, '.cache', '16x9', 'segments');
  return fs.existsSync(seg) ? fs.readdirSync(seg).filter((f) => f.endsWith('.mp4')).sort().map((f) => path.join(seg, f)) : [];
}

/** x264 默认在码流里写编码参数 SEI；Chromium 的编码器不写。 */
const hasX264Sei = (file) => fs.readFileSync(file).includes('x264 - core');

test('WKA_WEBCODECS=1 渲染全片：逐镜与成片时间轴检查通过，确为 WebCodecs 产物', opts, (t) => {
  const dir = makeFilm({
    s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect((t/s.T)*s.W*0.8,40,30,30);"),
    s02: SHOT("ctx.fillStyle='#1D4ED8';ctx.beginPath();ctx.arc(s.W/2,s.H/2,20+t*30,0,Math.PI*2);ctx.fill();"),
  });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const r = wka({ WKA_WEBCODECS: '1' }, 'render', dir);
  assert.equal(r.status, 0, r.stderr);
  // wka render 内部已对每镜 assertVideo、对成片 concat 结果 assertVideo；这里独立复查一遍
  const segs = segmentFiles(dir);
  assert.equal(segs.length, 2, `应有 2 个镜头分段：${segs}`);
  for (const file of segs) {
    const check = inspectVideo(file, { fps: 10, frames: 10 });
    assert.equal(check.ok, true, `${path.basename(file)}：${check.errors.join('；')}`);
    assert.equal(hasX264Sei(file), false, 'WebCodecs 产物不应带 x264 参数 SEI（走了 JPEG 路径才会带）');
  }
  const video = path.join(dir, '.cache', '16x9', 'video.mp4');
  const final = inspectVideo(video, { fps: 10, frames: 20 });
  assert.equal(final.ok, true, `成片 concat 时间轴：${final.errors.join('；')}`);
  assert.match(r.stdout + r.stderr, /WebCodecs/, '日志应声明使用 WebCodecs 编码');
});

test('未设 WKA_WEBCODECS 时仍走 JPEG 路径（零回归对照）', opts, (t) => {
  const dir = makeFilm({ s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect(20,20,30,30);") });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const r = wka({}, 'render', dir);
  assert.equal(r.status, 0, r.stderr);
  const segs = segmentFiles(dir);
  assert.equal(segs.length, 1);
  assert.equal(hasX264Sei(segs[0]), true, '默认路径应由 libx264 编码（码流带 x264 SEI）');
  assert.doesNotMatch(r.stdout + r.stderr, /WebCodecs/);
});

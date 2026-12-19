// WebCodecs 原型端到端验证：opt-in 路径接入现有时间轴/concat 检查，默认路径零变化。
// 需要真实的 Chromium + ffmpeg（wka setup）；缺依赖时整组跳过。
import { initializeProduction } from '../../plugin/engine/core/state.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { check } from '../../plugin/engine/pipelines/browser/index.mjs';
import { inspectVideo } from '../../plugin/engine/core/timing.mjs';
import { requireDep } from '../../plugin/engine/core/deps.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const WKA = path.join(ROOT, 'plugin/engine/bin/wka.mjs');
const ready = (await check()).ok;
const opts = { skip: ready ? false : 'browser 管线依赖未安装（运行 wka setup）', timeout: 120_000 };

const SHOT = (body) => `wk.shot({ render(ctx, t, s) { ctx.fillStyle = '#F2EDE3'; ctx.fillRect(0, 0, s.W, s.H); ${body} } });\n`;

function makeFilm(shots, extra = {}, { fps = 10 } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-wc-it-'));
  initializeProduction(dir);
  fs.mkdirSync(path.join(dir, 'shots'));
  for (const [id, src] of Object.entries(shots)) fs.writeFileSync(path.join(dir, 'shots', `${id}.js`), src);
  const film = {
    title: 'wc-it', style: 'ink-wash', size: [320, 180], fps, seed: 1,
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

test('WKA_WEBCODECS=strict 渲染全片：逐镜与成片时间轴检查通过，确为 WebCodecs 产物', opts, (t) => {
  const dir = makeFilm({
    s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect((t/s.T)*s.W*0.8,40,30,30);"),
    s02: SHOT("ctx.fillStyle='#1D4ED8';ctx.beginPath();ctx.arc(s.W/2,s.H/2,20+t*30,0,Math.PI*2);ctx.fill();"),
  }, {}, { fps: 30 });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const r = wka({ WKA_WEBCODECS: 'strict' }, 'render', dir);
  assert.equal(r.status, 0, r.stderr);
  // wka render 内部已对每镜 assertVideo、对成片 concat 结果 assertVideo；这里独立复查一遍
  const segs = segmentFiles(dir);
  assert.equal(segs.length, 2, `应有 2 个镜头分段：${segs}`);
  for (const file of segs) {
    const check = inspectVideo(file, { fps: 30, frames: 30 });
    assert.equal(check.ok, true, `${path.basename(file)}：${check.errors.join('；')}`);
    assert.equal(hasX264Sei(file), false, 'WebCodecs 产物不应带 x264 参数 SEI（走了 JPEG 路径才会带）');
  }
  const video = path.join(dir, '.cache', '16x9', 'video.mp4');
  const final = inspectVideo(video, { fps: 30, frames: 60 });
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

test('WKA_WEBCODECS_BITRATE 非法值在渲染前就报错', opts, (t) => {
  const dir = makeFilm({ s01: SHOT('') });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const r = wka({ WKA_WEBCODECS: '1', WKA_WEBCODECS_BITRATE: 'abc' }, 'render', dir);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /WKA_WEBCODECS_BITRATE/);
  assert.equal(segmentFiles(dir).length, 0, '不应产出任何分段');
});

test('渲染中途失败：无 .part 残留、无 ffmpeg 遗留，修复后重跑利用缓存恢复', opts, (t) => {
  const dir = makeFilm({
    s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect(20,20,30,30);"),
    s02: SHOT("if (s.frame >= 5) throw new Error('boom at frame ' + s.frame); ctx.fillRect(5,5,10,10);"),
  });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const env = { WKA_WEBCODECS: '1', WKA_WORKERS: '1' }; // 单 worker 保证 s01 先完成进缓存
  const first = wka(env, 'render', dir);
  assert.notEqual(first.status, 0);
  assert.match(first.stderr, /boom at frame 5/);
  const segDir = path.join(dir, '.cache', '16x9', 'segments');
  const leftovers = fs.existsSync(segDir) ? fs.readdirSync(segDir) : [];
  assert.equal(leftovers.filter((f) => f.endsWith('.part')).length, 0, `leftover: ${leftovers}`);
  assert.equal(leftovers.filter((f) => f.startsWith('s02-')).length, 0, '失败镜头不应留下分段');
  if (process.platform !== 'win32') {
    // pgrep 在 Windows 不存在；进程清理由 close/kill 逻辑保证，win32 下靠 .part 检查覆盖
    const ps = spawnSync('pgrep', ['-f', `ffmpeg.*${dir}`], { encoding: 'utf8' });
    assert.equal(ps.stdout.trim(), '', '不应有 ffmpeg 还在为这个片子运行');
  }

  // 修复镜头后重跑：s01 命中缓存，s02 重渲，全片成功
  fs.writeFileSync(path.join(dir, 'shots/s02.js'), SHOT("ctx.fillStyle='#1D4ED8';ctx.fillRect(5,5,10,10);"));
  const second = wka(env, 'render', dir);
  assert.equal(second.status, 0, second.stderr);
  assert.match(second.stdout, /s01 缓存命中/);
  const final = inspectVideo(path.join(dir, '.cache', '16x9', 'video.mp4'), { fps: 10, frames: 20 });
  assert.equal(final.ok, true, final.errors.join('；'));
});

// ———— 浏览器级：直接驱动页面注入函数，模拟 codec 不支持与编码器中途报错 ————

async function withWcPage(t, fn) {
  const { chromium } = requireDep('playwright');
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const html = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'wka-wc-page-')), 'host.html');
  fs.writeFileSync(html, '<html><body></body></html>');
  const page = await browser.newPage();
  try {
    await page.goto(pathToFileURL(html).href);
    await page.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 320;
      canvas.height = 180;
      document.body.appendChild(canvas);
      const ctx = canvas.getContext('2d');
      window.wk = {
        canvas,
        _renderAt: (id, meta, t) => {
          ctx.fillStyle = `hsl(${Math.round(t * 360)},70%,50%)`;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        },
      };
    });
    await fn(page);
  } finally {
    await browser.close();
    fs.rmSync(path.dirname(html), { recursive: true, force: true });
  }
}

test('codec 全部不支持时报错并列出候选与提示', opts, async (t) => {
  const { wcInitPage } = await import('../../plugin/engine/pipelines/browser/webcodecs.mjs');
  await withWcPage(t, async (page) => {
    await assert.rejects(
      page.evaluate(wcInitPage, { codecs: ['avc1.bogus00'], width: 320, height: 180, fps: 10, bitrate: 500000 }),
      /annexb 不可用.*avc1\.bogus00.*JPEG/s,
    );
  });
});

test('编码器中途异常：下一帧 evaluate 传播错误；error 回调状态也被检出', opts, async (t) => {
  const { wcInitPage, wcFramePage, wcFinishPage } = await import('../../plugin/engine/pipelines/browser/webcodecs.mjs');
  await withWcPage(t, async (page) => {
    const init = await page.evaluate(wcInitPage, { codecs: ['avc1.640034', 'avc1.4d0034'], width: 320, height: 180, fps: 10, bitrate: 500000 });
    assert.match(init.codec, /^avc1\./);
    const frameArgs = (i) => ({
      id: 's01', meta: { duration: 1, start: 0 }, t: i / 10, frame: i,
      keyFrame: i === 0, timestamp: Math.round((i * 1e6) / 10), duration: 100000, maxQueue: 4,
    });
    // 先正常跑两帧
    for (const i of [0, 1]) {
      const res = await page.evaluate(wcFramePage, frameArgs(i));
      assert.ok(Array.isArray(res.chunks));
    }
    // 注入同步异常：encode 直接抛
    await page.evaluate(() => {
      window.__wkWc.encoder.encode = () => { throw new Error('injected encode failure'); };
    });
    await assert.rejects(page.evaluate(wcFramePage, frameArgs(2)), /injected encode failure/);
    // 模拟异步 error 回调：状态置错后下一帧开头就应检出
    await page.evaluate(() => { window.__wkWc.error = 'simulated async codec failure'; });
    await assert.rejects(page.evaluate(wcFramePage, frameArgs(3)), /编码器此前报错.*simulated async codec failure/);
    // finish 也把错误抛出来而不是静默成功
    await assert.rejects(page.evaluate(wcFinishPage), /simulated async codec failure|flush 失败/);
  });
});

test('正常页面的 chunk 流单调且一帧一 chunk（真实编码器端到端行为）', opts, async (t) => {
  const { wcInitPage, wcFramePage, wcFinishPage, createChunkValidator } = await import('../../plugin/engine/pipelines/browser/webcodecs.mjs');
  await withWcPage(t, async (page) => {
    await page.evaluate(wcInitPage, { codecs: ['avc1.640034', 'avc1.4d0034'], width: 320, height: 180, fps: 10, bitrate: 500000 });
    const validator = createChunkValidator(10);
    let total = 0;
    for (let i = 0; i < 10; i++) {
      const res = await page.evaluate(wcFramePage, {
        id: 's01', meta: { duration: 1, start: 0 }, t: i / 10, frame: i,
        keyFrame: i === 0, timestamp: Math.round((i * 1e6) / 10), duration: 100000, maxQueue: 4,
      });
      validator.accept(res.chunks.map((c) => ({ timestamp: c.timestamp, type: c.type })));
      total += res.chunks.length;
    }
    const fin = await page.evaluate(wcFinishPage);
    validator.accept(fin.chunks.map((c) => ({ timestamp: c.timestamp, type: c.type })));
    total += fin.chunks.length;
    assert.equal(total, 10, '10 帧应恰好产出 10 个 chunk');
    assert.doesNotThrow(() => validator.finish());
  });
});

test('WKA_FRAME_PROFILE 在 WebCodecs 路径输出编码分段键，JPEG 路径结构不变', opts, (t) => {
  const wcDir = makeFilm({ s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect((t/s.T)*s.W*0.8,40,30,30);") });
  const jpegDir = makeFilm({ s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect((t/s.T)*s.W*0.8,40,30,30);") });
  t.after(() => { for (const d of [wcDir, jpegDir]) fs.rmSync(d, { recursive: true, force: true }); });

  const wcProfile = path.join(wcDir, 'frame-profile.json');
  const r1 = wka({ WKA_WEBCODECS: '1', WKA_FRAME_PROFILE: wcProfile, WKA_WORKERS: '1' }, 'render', wcDir, '--proxy');
  assert.equal(r1.status, 0, r1.stderr);
  const wc = JSON.parse(fs.readFileSync(wcProfile, 'utf8'));
  assert.equal(wc.shots.length, 1);
  const wcTotals = wc.shots[0].totals;
  for (const key of ['renderMs', 'videoFrameMs', 'encodeSubmitMs', 'encodeWaitMs', 'drainMs', 'transportMs', 'ffmpegWriteMs', 'ffmpegEndMs', 'flushMs']) {
    assert.ok(Number.isFinite(wcTotals[key]), `WebCodecs profile 缺 ${key}`);
  }
  assert.ok(wcTotals.videoFrameMs + wcTotals.encodeSubmitMs >= 0);
  assert.ok(wc.shots[0].codec?.startsWith('avc1.'), 'profile 应记录实际 codec');
  assert.equal(wc.shots[0].frameBytes.length, wc.shots[0].frames, 'frameBytes 按帧序号归属');

  const jpegProfile = path.join(jpegDir, 'frame-profile.json');
  const r2 = wka({ WKA_WEBCODECS: '0', WKA_FRAME_PROFILE: jpegProfile, WKA_WORKERS: '1' }, 'render', jpegDir, '--proxy');
  assert.equal(r2.status, 0, r2.stderr);
  const jpeg = JSON.parse(fs.readFileSync(jpegProfile, 'utf8'));
  const jpegKeys = Object.keys(jpeg.shots[0].totals).sort();
  assert.deepEqual(jpegKeys, ['decodeMs', 'evaluateMs', 'ffmpegEndMs', 'ffmpegWriteMs', 'grabMs', 'renderMs', 'transportMs'], 'JPEG 路径 profile 键结构不得变化');
});

test('JPEG 与 WebCodecs 缓存域隔离：同一片子换路径必须重渲，不吃对方缓存', opts, (t) => {
  const dir = makeFilm({ s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect(20,20,30,30);") });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  // 先 JPEG 渲染，再开 WebCodecs：不得命中 JPEG 缓存
  assert.equal(wka({}, 'render', dir).status, 0);
  const second = wka({ WKA_WEBCODECS: '1' }, 'render', dir);
  assert.equal(second.status, 0, second.stderr);
  assert.doesNotMatch(second.stdout, /s01\S* 缓存命中/, 'WebCodecs 不得命中 JPEG 路径的缓存');
  // 反向：再跑普通 JPEG，应命中 JPEG 自己最初的缓存（两域共存，互不污染）
  const third = wka({}, 'render', dir);
  assert.equal(third.status, 0, third.stderr);
  assert.match(third.stdout, /s01\S* 缓存命中/, 'JPEG 域自己的缓存应保留可用');
  // 两个域的分段文件同时存在
  assert.ok(segmentFiles(dir).length >= 2, `两域分段应同时存在：${segmentFiles(dir)}`);
});

test('WKA_WEBCODECS_BITRATE 覆盖值进入缓存域：不同码率不互相吃缓存', opts, (t) => {
  const dir = makeFilm({ s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect(20,20,30,30);") });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  assert.equal(wka({ WKA_WEBCODECS: '1', WKA_WEBCODECS_BITRATE: '500000' }, 'render', dir).status, 0);
  const hi = wka({ WKA_WEBCODECS: '1', WKA_WEBCODECS_BITRATE: '2000000' }, 'render', dir);
  assert.equal(hi.status, 0, hi.stderr);
  assert.doesNotMatch(hi.stdout, /s01\S* 缓存命中/, '码率不同不得命中缓存');
  // 相同码率再跑应命中
  const again = wka({ WKA_WEBCODECS: '1', WKA_WEBCODECS_BITRATE: '2000000' }, 'render', dir);
  assert.equal(again.status, 0, again.stderr);
  assert.match(again.stdout, /s01\S* 缓存命中/);
});

// ———— 生产接入语义（issue #200）：proxy 默认启用 lenient，native 不变 ————

test('生产语义：proxy 无 env 默认走 WebCodecs（无 x264 SEI），日志声明编码器', opts, (t) => {
  const dir = makeFilm({
    s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect((t/s.T)*s.W*0.8,40,30,30);"),
    s02: SHOT("ctx.fillStyle='#1D4ED8';ctx.beginPath();ctx.arc(s.W/2,s.H/2,20+t*30,0,Math.PI*2);ctx.fill();"),
  }, {}, { fps: 10 });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const r = wka({}, 'render', dir, '--proxy');
  assert.equal(r.status, 0, r.stderr);
  const segs = segmentFiles(dir);
  assert.equal(segs.length, 2);
  for (const file of segs) {
    assert.equal(hasX264Sei(file), false, 'proxy 默认应走 WebCodecs（产物无 x264 SEI）');
    const check = inspectVideo(file, { fps: 10, frames: 10 });
    assert.equal(check.ok, true, `${path.basename(file)}：${check.errors.join('；')}`);
  }
  assert.match(r.stdout + r.stderr, /WebCodecs/, '日志应声明 WebCodecs');
});

test('生产语义：native 无 env 仍走 JPEG（有 x264 SEI，零回归）', opts, (t) => {
  const dir = makeFilm({ s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect(20,20,30,30);") });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const r = wka({}, 'render', dir);
  assert.equal(r.status, 0, r.stderr);
  const segs = segmentFiles(dir);
  assert.equal(segs.length, 1);
  assert.equal(hasX264Sei(segs[0]), true, 'native 默认应保持 JPEG→x264');
});

test('生产语义：WKA_WEBCODECS=0 时 proxy 也走 JPEG', opts, (t) => {
  const dir = makeFilm({ s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect(20,20,30,30);") });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const r = wka({ WKA_WEBCODECS: '0' }, 'render', dir, '--proxy');
  assert.equal(r.status, 0, r.stderr);
  const segs = segmentFiles(dir);
  assert.equal(segs.length, 1);
  assert.equal(hasX264Sei(segs[0]), true, '=0 应强制 JPEG');
  assert.doesNotMatch(r.stdout + r.stderr, /WebCodecs 实验编码|WebCodecs avc/, '日志不应出现编码器初始化');
});

test('生产语义：preview --native 组合（daily+非 proxy）不走 WebCodecs', opts, (t) => {
  // preview --native 是质量验收用途，标定结论要求它留在 JPEG（spec 论证）
  const dir = makeFilm({ s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect(20,20,30,30);") });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const r = wka({}, 'preview', dir, '--native');
  assert.equal(r.status, 0, r.stderr);
  const segs = segmentFiles(dir);
  if (segs.length) assert.equal(hasX264Sei(segs[0]), true, 'preview --native 应保持 JPEG');
});

// ———— lenient 回退路径（issue #200）：测试钩子仅在集成测试使用 ————

test('lenient 回退：探针失败（钩子模拟）时 proxy 渲染成功走 JPEG，日志说明回退', opts, (t) => {
  const dir = makeFilm({ s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect(20,20,30,30);") });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const r = wka({ WKA_WEBCODECS_TEST_PROBE_FAIL: '1' }, 'render', dir, '--proxy');
  assert.equal(r.status, 0, r.stderr);
  const segs = segmentFiles(dir);
  assert.equal(segs.length, 1);
  assert.equal(hasX264Sei(segs[0]), true, '探针失败应回退 JPEG（产物有 x264 SEI）');
  assert.match(r.stdout + r.stderr, /WebCodecs 不可用.*JPEG/, '日志应说明回退');
});

test('strict 模式探针失败（钩子模拟）直接报错并提示回退用法', opts, (t) => {
  const dir = makeFilm({ s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect(20,20,30,30);") });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const r = wka({ WKA_WEBCODECS: 'strict', WKA_WEBCODECS_TEST_PROBE_FAIL: '1' }, 'render', dir, '--proxy');
  assert.notEqual(r.status, 0, 'strict 探针失败应报错');
  assert.match(r.stderr, /WKA_WEBCODECS=1|移除该环境变量/, '错误信息应提示如何回退');
  assert.equal(segmentFiles(dir).length, 0, '不应产出分段');
});

test('lenient 回退：编码中途失败（钩子模拟）该镜头重试走 JPEG，产物合法且日志说明', opts, (t) => {
  const dir = makeFilm({
    s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect((t/s.T)*s.W*0.8,40,30,30);"),
  }, {}, { fps: 10 });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const r = wka({ WKA_WEBCODECS_TEST_FAIL_AFTER: '3' }, 'render', dir, '--proxy');
  assert.equal(r.status, 0, `中途失败应回退成功：${r.stderr}`);
  const segs = segmentFiles(dir);
  assert.equal(segs.length, 1);
  assert.equal(hasX264Sei(segs[0]), true, '重试走 JPEG，产物应有 x264 SEI');
  const check = inspectVideo(segs[0], { fps: 10, frames: 10 });
  assert.equal(check.ok, true, `产物时间轴：${check.errors.join('；')}`);
  assert.match(r.stdout + r.stderr, /WebCodecs.*失败.*JPEG|改用 JPEG/, '日志应说明中途回退');
  const segDir = path.join(dir, '.cache', '16x9', 'segments');
  assert.equal(fs.readdirSync(segDir).filter((f) => f.endsWith('.part')).length, 0, '不应有 .part 残留');
});

test('strict 模式编码中途失败（钩子模拟）不回退直接报错', opts, (t) => {
  const dir = makeFilm({ s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect(20,20,30,30);") }, {}, { fps: 10 });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const r = wka({ WKA_WEBCODECS: 'strict', WKA_WEBCODECS_TEST_FAIL_AFTER: '3' }, 'render', dir, '--proxy');
  assert.notEqual(r.status, 0, 'strict 中途失败不应回退');
  assert.equal(segmentFiles(dir).length, 0, '不应产出分段');
});

test('生产缓存域：auto+proxy（WebCodecs）与 =0（JPEG）互不命中，同模式重复渲染全命中', opts, (t) => {
  const dir = makeFilm({ s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect(20,20,30,30);") }, {}, { fps: 10 });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  const wc1 = wka({}, 'render', dir, '--proxy');
  assert.equal(wc1.status, 0, wc1.stderr);
  assert.doesNotMatch(wc1.stdout, /缓存命中/, '首次渲染无缓存');

  // 同模式重复：全命中
  const wc2 = wka({}, 'render', dir, '--proxy');
  assert.equal(wc2.status, 0, wc2.stderr);
  assert.match(wc2.stdout, /s01 缓存命中/, 'WebCodecs 重复渲染应命中自己的缓存');

  // 切到 =0（JPEG）：不得吃 WebCodecs 产物的缓存。目录里同时存在两个域的分段，按域选文件
  const jpeg1 = wka({ WKA_WEBCODECS: '0' }, 'render', dir, '--proxy');
  assert.equal(jpeg1.status, 0, jpeg1.stderr);
  assert.doesNotMatch(jpeg1.stdout, /缓存命中/, 'JPEG 路径不应吃 WebCodecs 缓存');
  const jpegSeg = segmentFiles(dir).find((f) => !path.basename(f).includes('-wc-'));
  assert.ok(jpegSeg, `应有 JPEG 域分段：${segmentFiles(dir)}`);
  assert.equal(hasX264Sei(jpegSeg), true);

  // 再切回 auto：仍命中最初的 WebCodecs 缓存（域隔离是双向的）
  const wc3 = wka({}, 'render', dir, '--proxy');
  assert.equal(wc3.status, 0, wc3.stderr);
  assert.match(wc3.stdout, /s01 缓存命中/, '切回 WebCodecs 应命中最初的缓存');
  const wcSeg = segmentFiles(dir).find((f) => path.basename(f).includes('-wc-'));
  assert.ok(wcSeg, '应有 WebCodecs 域分段');
  assert.equal(hasX264Sei(wcSeg), false);
});

test('并行渲染与串行的解码像素逐比特一致（issue #203 并行安全性回归）', opts, (t) => {
  const shots = {
    s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect((t/s.T)*s.W*0.8,40,30,30);"),
    s02: SHOT("ctx.fillStyle='#1D4ED8';ctx.beginPath();ctx.arc(s.W/2,s.H/2,20+t*30,0,Math.PI*2);ctx.fill();"),
    s03: SHOT("ctx.fillStyle='#0F766E';ctx.fillRect(30,20+t*40,50,20);"),
  };
  const dirs = [];
  t.after(() => { for (const d of dirs) fs.rmSync(d, { recursive: true, force: true }); });
  const decodedHash = (dir) => {
    const hash = crypto.createHash('sha256');
    for (const file of segmentFiles(dir)) {
      const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], { encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 });
      assert.equal(r.status, 0, `解码失败：${file}`);
      hash.update(r.stdout);
    }
    return hash.digest('hex');
  };
  const hashes = [];
  for (const workers of ['1', '3']) {
    const dir = makeFilm(shots, {}, { fps: 30 });
    dirs.push(dir);
    const r = wka({ WKA_WEBCODECS: 'strict', WKA_WORKERS: workers }, 'render', dir, '--proxy');
    assert.equal(r.status, 0, `workers=${workers}：${r.stderr}`);
    assert.equal(segmentFiles(dir).length, 3, `workers=${workers} 应有 3 个分段`);
    hashes.push(decodedHash(dir));
  }
  assert.equal(hashes[0], hashes[1], 'workers=1 与 workers=3 的解码像素必须逐比特一致（openh264 码流字节含运行时元数据、不以字节断言；判据见 spec 修订 1）');
});

// ———— 镜内分段并行（issue #205）：超长镜头切 chunk 并行渲染后镜内拼接 ————

const LONG_SHOT = (body) => SHOT(`ctx.fillStyle='#D97757';ctx.fillRect((t/s.T)*s.W*0.8,40,30,30);${body}`);

test('镜内分段：单镜 180f@proxy workers=3 切 3 chunk，组装后仍一个分段且时间轴合法', opts, (t) => {
  const dir = makeFilm({ s01: LONG_SHOT("ctx.fillStyle='#1D4ED8';ctx.beginPath();ctx.arc(s.W/2,s.H/2,20+t*30,0,Math.PI*2);ctx.fill();") }, {}, { fps: 30 });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  // film.json duration 需 >4s 才触发分割：makeFilm 默认 duration=1，改写为 12s
  const filmFile = path.join(dir, 'film.json');
  const film = JSON.parse(fs.readFileSync(filmFile, 'utf8'));
  film.shots[0].duration = 12;
  fs.writeFileSync(filmFile, JSON.stringify(film));

  const r = wka({ WKA_WEBCODECS: 'strict', WKA_WORKERS: '3' }, 'render', dir, '--proxy');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /s01 分 3 段并行渲染/, '应声明镜内分段');
  const segs = segmentFiles(dir);
  assert.equal(segs.length, 1, `镜内分段应组装为单个镜头分段：${segs}`);
  const check = inspectVideo(segs[0], { fps: 15, frames: 180 });
  assert.equal(check.ok, true, `组装分段时间轴：${check.errors.join('；')}`);
  const video = path.join(dir, '.cache', '16x9', 'video-proxy.mp4');
  const final = inspectVideo(video, { fps: 15, frames: 180 });
  assert.equal(final.ok, true, `成片时间轴：${final.errors.join('；')}`);
  // chunk 中间产物不得残留（segments 目录与 workDir 全面检查）
  const leftovers = [];
  const walk = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.chunk|\.chunks\.txt|\.part$/.test(f.name)) leftovers.push(p); } };
  walk(path.join(dir, '.cache'));
  assert.deepEqual(leftovers, [], `chunk 中间产物残留：${leftovers}`);
  // 缓存语义不变：二次渲染命中镜头级缓存
  const r2 = wka({ WKA_WEBCODECS: 'strict', WKA_WORKERS: '3' }, 'render', dir, '--proxy');
  assert.equal(r2.status, 0, r2.stderr);
  assert.match(r2.stdout, /s01 缓存命中/, '组装产物应按镜头粒度进缓存');
});

test('镜内分段：混合镜头——长镜分段、短镜不分，分段数=镜头数', opts, (t) => {
  const dir = makeFilm({
    s01: LONG_SHOT("ctx.fillStyle='#0F766E';ctx.fillRect(30,20+t*40,50,20);"),
    s02: SHOT("ctx.fillStyle='#9333EA';ctx.fillRect(10,10,20,20);"),
  }, {}, { fps: 30 });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const filmFile = path.join(dir, 'film.json');
  const film = JSON.parse(fs.readFileSync(filmFile, 'utf8'));
  film.shots[0].duration = 12; // 180f → 分段
  film.shots[1].duration = 2;  // 30f → 不分
  fs.writeFileSync(filmFile, JSON.stringify(film));

  const r = wka({ WKA_WEBCODECS: 'strict', WKA_WORKERS: '3' }, 'render', dir, '--proxy');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /s01 分 3 段并行渲染/, '长镜应分段');
  assert.doesNotMatch(r.stdout, /s02 分 \d+ 段/, '短镜不应分段');
  const segs = segmentFiles(dir);
  assert.equal(segs.length, 2, `两镜应各产出一个分段：${segs.map((f) => path.basename(f))}`);
  const byFrames = segs.map((f) => ({ f, frames: inspectVideo(f, { fps: 15 }).frames }));
  assert.deepEqual(byFrames.map((s) => s.frames).sort((a, b) => a - b), [30, 180], '分段帧数应为 30+180');
});

test('镜内分段：WKA_SHOT_SPLIT=0 关闭后长镜走原路径，产物同样合法', opts, (t) => {
  const dir = makeFilm({ s01: LONG_SHOT("") }, {}, { fps: 30 });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const filmFile = path.join(dir, 'film.json');
  const film = JSON.parse(fs.readFileSync(filmFile, 'utf8'));
  film.shots[0].duration = 12;
  fs.writeFileSync(filmFile, JSON.stringify(film));
  const r = wka({ WKA_WEBCODECS: 'strict', WKA_WORKERS: '3', WKA_SHOT_SPLIT: '0' }, 'render', dir, '--proxy');
  assert.equal(r.status, 0, r.stderr);
  const segs = segmentFiles(dir);
  assert.equal(segs.length, 1);
  assert.equal(inspectVideo(segs[0], { fps: 15, frames: 180 }).ok, true);
});

test('镜内分段：lenient 中途失败——未完成 chunk 改 JPEG 重试，混合分段拼接合法', opts, (t) => {
  const dir = makeFilm({ s01: LONG_SHOT("") }, {}, { fps: 30 });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const filmFile = path.join(dir, 'film.json');
  const film = JSON.parse(fs.readFileSync(filmFile, 'utf8'));
  film.shots[0].duration = 12;
  fs.writeFileSync(filmFile, JSON.stringify(film));
  // 每 chunk 前 3 帧正常、第 4 帧起注入失败（chunk 局部序号）→ 全部 chunk 回退 JPEG
  const r = wka({ WKA_WEBCODECS_TEST_FAIL_AFTER: '3', WKA_WORKERS: '3' }, 'render', dir, '--proxy');
  assert.equal(r.status, 0, `分段回退应成功：${r.stderr}`);
  assert.match(r.stdout, /s01 分 \d+ 段并行渲染/, '回退测试前提：镜头确实分段');
  const segs = segmentFiles(dir);
  assert.equal(segs.length, 1, '回退后仍应组装为单段');
  const check = inspectVideo(segs[0], { fps: 15, frames: 180 });
  assert.equal(check.ok, true, `回退产物时间轴：${check.errors.join('；')}`);
  assert.equal(hasX264Sei(segs[0]), true, '全部 chunk 回退 JPEG 后产物应含 x264 SEI');
  assert.match(r.stdout + r.stderr, /WebCodecs.*失败.*JPEG|改用 JPEG/, '日志应说明回退');
});

test('镜内分段：分割 vs 不分割解码像素差异在编码损失容差内（issue #205 验收判据）', opts, (t) => {
  const shots = { s01: LONG_SHOT("ctx.fillStyle='#1D4ED8';ctx.beginPath();ctx.arc(s.W/2,s.H/2,20+t*30,0,Math.PI*2);ctx.fill();") };
  const dirs = [];
  t.after(() => { for (const d of dirs) fs.rmSync(d, { recursive: true, force: true }); });
  const renderVariant = (split) => {
    const dir = makeFilm(shots, {}, { fps: 30 });
    dirs.push(dir);
    const filmFile = path.join(dir, 'film.json');
    const film = JSON.parse(fs.readFileSync(filmFile, 'utf8'));
    film.shots[0].duration = 12;
    fs.writeFileSync(filmFile, JSON.stringify(film));
    const env = { WKA_WEBCODECS: 'strict', WKA_WORKERS: '3' };
    if (!split) env.WKA_SHOT_SPLIT = '0';
    const r = wka(env, 'render', dir, '--proxy');
    assert.equal(r.status, 0, `split=${split}：${r.stderr}`);
    return segmentFiles(dir)[0];
  };
  const decoded = (file) => {
    const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], { encoding: 'buffer', maxBuffer: 128 * 1024 * 1024 });
    assert.equal(r.status, 0, `解码失败：${file}`);
    return r.stdout;
  };
  const A = decoded(renderVariant(true));
  const B = decoded(renderVariant(false));
  assert.equal(A.length, B.length, '分割与不分割帧数/尺寸应一致');
  // 实测标定（2026-12-19 hanjiang proxy）：maxAbs=14、meanAbs=1.05，最差帧聚集 chunk 边界。
  // 阈值取 ~4× 余量：能抓住帧错位/内容损坏（diff>>64），放过编码器状态重置噪声。
  let maxDiff = 0, sum = 0;
  for (let k = 0; k < A.length; k++) {
    const d = Math.abs(A[k] - B[k]);
    if (d > maxDiff) maxDiff = d;
    sum += d;
  }
  assert.ok(maxDiff < 64, `分割产物最大像素差 ${maxDiff} 超容差（帧错位/损坏特征）`);
  assert.ok(sum / A.length < 2.5, `分割产物平均像素差 ${(sum / A.length).toFixed(3)} 超容差`);
});

test('镜内分段：饱和队列（镜头数≥workers 且无长尾）不分割——梯子实测的负收益防护', opts, (t) => {
  // 4×8s=120f 均匀镜头，workers=3：每镜都超 TARGET 但队列已饱和，无长尾 → 不分
  const dir = makeFilm({
    s01: LONG_SHOT("ctx.fillStyle='#D97757';ctx.fillRect(20,20,30,30);"),
    s02: LONG_SHOT("ctx.fillStyle='#1D4ED8';ctx.fillRect(40,40,30,30);"),
    s03: LONG_SHOT("ctx.fillStyle='#0F766E';ctx.fillRect(60,60,30,30);"),
    s04: LONG_SHOT("ctx.fillStyle='#9333EA';ctx.fillRect(80,80,30,30);"),
  }, {}, { fps: 30 });
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const filmFile = path.join(dir, 'film.json');
  const film = JSON.parse(fs.readFileSync(filmFile, 'utf8'));
  for (const s of film.shots) s.duration = 8;
  fs.writeFileSync(filmFile, JSON.stringify(film));
  const r = wka({ WKA_WEBCODECS: 'strict', WKA_WORKERS: '3' }, 'render', dir, '--proxy');
  assert.equal(r.status, 0, r.stderr);
  assert.doesNotMatch(r.stdout, /分 \d+ 段并行渲染/, '饱和均匀队列不应分段');
  assert.equal(segmentFiles(dir).length, 4);
});

test('probe 磁盘缓存（issue #209）：首次渲染写缓存，二次渲染跳过 probe 相，WKA_PROBE_CACHE=0 禁用', opts, (t) => {
  const dir = makeFilm({
    s01: SHOT("ctx.fillStyle='#D97757';ctx.fillRect((t/s.T)*s.W*0.8,40,30,30);"),
  });
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-wc-home-'));
  t.after(() => { fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(home, { recursive: true, force: true }); });
  const phases1 = path.join(dir, 'ph1.json');
  const phases2 = path.join(dir, 'ph2.json');
  const phases3 = path.join(dir, 'ph3.json');
  const env = { WUKONG_ANIMATION_HOME: home };

  const r1 = wka({ ...env, WKA_PHASE_TIMING_FILE: phases1 }, 'render', dir, '--proxy');
  assert.equal(r1.status, 0, r1.stderr);
  const p1 = JSON.parse(fs.readFileSync(phases1, 'utf8'));
  assert.ok(p1.some((r) => r.name === 'rs.probe'), '首次渲染必须有 probe 相');

  const r2 = wka({ ...env, WKA_PHASE_TIMING_FILE: phases2 }, 'render', dir, '--proxy', '--force');
  assert.equal(r2.status, 0, r2.stderr);
  const p2 = JSON.parse(fs.readFileSync(phases2, 'utf8'));
  assert.ok(p2.some((r) => r.name === 'rs.probeCacheHit'), '缓存命中后第二次渲染必须命中缓存');

  const r3 = wka({ ...env, WKA_PHASE_TIMING_FILE: phases3, WKA_PROBE_CACHE: '0' }, 'render', dir, '--proxy', '--force');
  assert.equal(r3.status, 0, r3.stderr);
  const p3 = JSON.parse(fs.readFileSync(phases3, 'utf8'));
  assert.ok(!p3.some((r) => r.name === 'rs.probeCacheHit'), 'WKA_PROBE_CACHE=0 不得命中缓存');
  assert.ok(p3.some((r) => r.name === 'rs.probe'), 'WKA_PROBE_CACHE=0 必须重新探测');
});

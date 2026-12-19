#!/usr/bin/env node
// videoFrameMs 光栅 flush 机制探针（issue #207）。回答四个机制问题：
//   Q1 createImageBitmap(canvas) 的光栅在后台线程还是主线程？（流水线可行性）
//   Q2 transferToImageBitmap / 位图传递是否强制同步光栅？
//   Q3 worker 内 VideoFrame+encode 是否可行，flush 是否计在 worker 线程？
//   Q4 流水线化后 60 帧总 wall 对比基线差多少？
// 用法：node tools/probe-raster-offload.mjs [--frames 60]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { requireDep } from '../plugin/engine/core/deps.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const HOST_HTML = `<html><body></body><script>
// 重负载绘制：模拟 ink-wash 的光栅成本画像（多层径向渐变+shadowBlur+路径）
window.setupHeavy = (W, H) => {
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  document.body.appendChild(canvas);
  window.cv = canvas;
  window.cx = canvas.getContext('2d');
};
window.heavyRender = (t) => {
  const ctx = window.cx, W = window.cv.width, H = window.cv.height;
  ctx.fillStyle = '#F2EDE3'; ctx.fillRect(0, 0, W, H);
  for (let k = 0; k < 40; k++) {
    const x = W * (0.15 + 0.7 * ((k * 0.618 + t * 0.1) % 1));
    const y = H * (0.2 + 0.6 * ((k * 0.377 + t * 0.07) % 1));
    const r = 40 + 90 * ((k * 0.5 + t * 0.2) % 1);
    const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
    g.addColorStop(0, 'rgba(30,30,40,0.55)');
    g.addColorStop(1, 'rgba(30,30,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 18;
  for (let k = 0; k < 8; k++) {
    ctx.strokeStyle = 'rgba(20,20,30,0.6)'; ctx.lineWidth = 3 + (k % 3) * 2;
    ctx.beginPath();
    ctx.moveTo(W * 0.1, H * (0.2 + k * 0.08));
    ctx.bezierCurveTo(W * 0.4, H * (0.1 + k * 0.1 + t * 0.02), W * 0.6, H * (0.3 + k * 0.06), W * 0.9, H * (0.2 + k * 0.08));
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#1a1a22';
  ctx.font = '40px serif';
  ctx.fillText('寒江 ' + t.toFixed(2), W * 0.7, H * 0.85);
};
</script>`;

// worker：收位图 → VideoFrame → encode → 计账返回
const WORKER_CODE = `
let enc = null, codec = null, chunks = [];
self.onmessage = async (e) => {
  const m = e.data;
  if (m.type === 'init') {
    chunks = [];
    codec = m.codec;
    enc = new VideoEncoder({
      output: (c) => { chunks.push({ byteLength: c.byteLength, timestamp: c.timestamp, type: c.type, data: new Uint8Array(c.byteLength) }); },
      error: (err) => { self.postMessage({ type: 'error', message: String(err) }); },
    });
    enc.configure({ codec: m.codec, width: m.width, height: m.height, bitrate: m.bitrate, avc: { format: 'annexb' }, latencyMode: 'quality' });
    self.postMessage({ type: 'inited' });
  } else if (m.type === 'frame') {
    const t0 = performance.now();
    const vf = new VideoFrame(m.bitmap, { timestamp: m.timestamp, duration: m.duration });
    const t1 = performance.now();
    enc.encode(vf, { keyFrame: m.keyFrame });
    vf.close();
    m.bitmap.close();
    const t2 = performance.now();
    self.postMessage({ type: 'frameDone', index: m.index, videoFrameMs: t1 - t0, encodeMs: t2 - t1 });
  } else if (m.type === 'flush') {
    await enc.flush();
    const n = chunks.length;
    self.postMessage({ type: 'flushed', chunkCount: n });
  }
};
`;

function parseArgs(argv) {
  const o = { frames: 60 };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--frames') o.frames = Number(argv[++i]);
  }
  return o;
}

const args = parseArgs(process.argv.slice(2));
const { chromium } = requireDep('playwright');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-raster-probe-'));
const hostFile = path.join(tmp, 'host.html');
fs.writeFileSync(hostFile, HOST_HTML);
const W = 960, H = 540, FRAMES = args.frames;

const browser = await chromium.launch({
  args: ['--allow-file-access-from-files', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-accelerated-2d-canvas', '--font-render-hinting=none'],
});
try {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.goto(pathToFileURL(hostFile).href);
  await page.evaluate(({ W, H }) => window.setupHeavy(W, H), { W, H });

  // ———— E1 基线：render + VideoFrame(canvas)（不加编码器，纯测光栅）————
  const e1 = await page.evaluate((frames) => {
    const out = [];
    for (let i = 0; i < frames; i++) {
      const t0 = performance.now();
      window.heavyRender(i / 15);
      const t1 = performance.now();
      const vf = new VideoFrame(window.cv, { timestamp: i * 66667, duration: 66667 });
      const t2 = performance.now();
      vf.close();
      out.push({ render: t1 - t0, videoFrame: t2 - t1 });
    }
    const sum = (k) => out.reduce((a, b) => a + b[k], 0);
    return { n: frames, renderMs: sum('render'), videoFrameMs: sum('videoFrame'), perFrame: out.slice(0, 5) };
  }, FRAMES);
  console.log(`E1 基线：render=${(e1.renderMs / FRAMES).toFixed(2)}ms/f videoFrame=${(e1.videoFrameMs / FRAMES).toFixed(2)}ms/f（前5帧 vf=${e1.perFrame.map((p) => p.videoFrame.toFixed(1)).join(',')}）`);

  // ———— E2 createImageBitmap：串行 vs 重叠 ————
  // 串行：render → await createImageBitmap → VideoFrame
  const e2serial = await page.evaluate(async (frames) => {
    const t0 = performance.now();
    let renderMs = 0, bitmapMs = 0, vfMs = 0;
    for (let i = 0; i < frames; i++) {
      const r0 = performance.now();
      window.heavyRender(i / 15);
      const r1 = performance.now();
      const bmp = await createImageBitmap(window.cv);
      const r2 = performance.now();
      const vf = new VideoFrame(bmp, { timestamp: i * 66667 });
      vf.close(); bmp.close();
      const r3 = performance.now();
      renderMs += r1 - r0; bitmapMs += r2 - r1; vfMs += r3 - r2;
    }
    return { wallMs: performance.now() - t0, renderMs, bitmapMs, vfMs };
  }, FRAMES);
  console.log(`E2 串行 bitmap：wall=${e2serial.wallMs.toFixed(0)}ms render=${(e2serial.renderMs / FRAMES).toFixed(2)} bitmap=${(e2serial.bitmapMs / FRAMES).toFixed(2)} vfFromBitmap=${(e2serial.vfMs / FRAMES).toFixed(2)} ms/f`);

  // 重叠：frame N 的 bitmap 创建与 frame N+1 的 render 并发——若光栅在后台，wall 应显著小于串行
  const e2overlap = await page.evaluate(async (frames) => {
    const t0 = performance.now();
    let pending = null;
    const results = [];
    for (let i = 0; i < frames; i++) {
      window.heavyRender(i / 15);
      const p = createImageBitmap(window.cv); // 不 await——光栅若在后台，下一轮 render 可并行
      if (pending) {
        const bmp = await pending;
        const vf = new VideoFrame(bmp, { timestamp: (i - 1) * 66667 });
        vf.close(); bmp.close();
      }
      pending = p;
    }
    if (pending) { const bmp = await pending; const vf = new VideoFrame(bmp, { timestamp: (frames - 1) * 66667 }); vf.close(); bmp.close(); }
    return { wallMs: performance.now() - t0 };
  }, FRAMES);
  console.log(`E2 重叠 bitmap：wall=${e2overlap.wallMs.toFixed(0)}ms（串行 ${e2serial.wallMs.toFixed(0)}ms → 重叠收益 ${((1 - e2overlap.wallMs / e2serial.wallMs) * 100).toFixed(0)}%）`);

  // ———— Q1 判定：createImageBitmap 期间主线程是否可并行工作 ————
  const q1 = await page.evaluate(async () => {
    window.heavyRender(1.0);
    const spin = (ms) => { const end = performance.now() + ms; while (performance.now() < end); };
    // 测试：启动 bitmap 创建后立即在主线程 spin 30ms。若光栅在后台线程，
    // bitmap promise 应在 spin 结束后很快 resolve（光栅与 spin 并行完成）
    const t0 = performance.now();
    const p = createImageBitmap(window.cv);
    const started = performance.now();
    spin(30);
    const spinDone = performance.now();
    await p.then((b) => b.close());
    const resolved = performance.now();
    return { launchMs: started - t0, spinEndMs: spinDone - t0, resolveMs: resolved - t0 };
  });
  console.log(`Q1 bitmap 启动=${q1.launchMs.toFixed(1)}ms spin结束=${q1.spinEndMs.toFixed(1)}ms resolve=${q1.resolveMs.toFixed(1)}ms——resolve≈spin结束 ⇒ 光栅在后台并行；resolve远大于 ⇒ 光栅排队在主线程`);

  // ———— E3 worker 路径：位图 postMessage 到 worker，worker 内 VideoFrame+encode ————
  const workerUrl = await page.evaluate((code) => {
    const blob = new Blob([code], { type: 'text/javascript' });
    return URL.createObjectURL(blob);
  }, WORKER_CODE);
  const e3 = await page.evaluate(async ({ workerUrl, frames, W, H }) => {
    const worker = new Worker(workerUrl);
    const frameDone = [];
    let initResolve;
    worker.onmessage = (e) => {
      if (e.data.type === 'inited') initResolve();
      else if (e.data.type === 'frameDone') frameDone.push(e.data);
      else if (e.data.type === 'flushed') flushResolve?.(e.data);
    };
    await new Promise((r) => { initResolve = r; worker.postMessage({ type: 'init', codec: 'avc1.640034', width: W, height: H, bitrate: 2000000 }); });
    // 流水线：主线程 render+bitmap+post，worker 异步 vf+encode
    const t0 = performance.now();
    let renderMs = 0, bitmapMs = 0, postMs = 0;
    for (let i = 0; i < frames; i++) {
      const r0 = performance.now();
      window.heavyRender(i / 15);
      const r1 = performance.now();
      const bmp = await createImageBitmap(window.cv);
      const r2 = performance.now();
      worker.postMessage({ type: 'frame', bitmap: bmp, index: i, timestamp: i * 66667, duration: 66667, keyFrame: i % 45 === 0 }, [bmp]);
      const r3 = performance.now();
      renderMs += r1 - r0; bitmapMs += r2 - r1; postMs += r3 - r2;
    }
    const mainLoopMs = performance.now() - t0;
    let flushResolve;
    const flushed = new Promise((r) => { flushResolve = r; });
    worker.postMessage({ type: 'flush' });
    await flushed;
    const totalMs = performance.now() - t0;
    worker.terminate();
    const vfTotal = frameDone.reduce((a, b) => a + b.videoFrameMs, 0);
    const encTotal = frameDone.reduce((a, b) => a + b.encodeMs, 0);
    return { mainLoopMs, totalMs, renderMs, bitmapMs, postMs, workerVfMs: vfTotal, workerEncMs: encTotal, workerFrames: frameDone.length };
  }, { workerUrl, frames: FRAMES, W, H });
  console.log(`E3 worker 流水线：主线程 loop=${e3.mainLoopMs.toFixed(0)}ms total=${e3.totalMs.toFixed(0)}ms；主线程 render=${(e3.renderMs / FRAMES).toFixed(2)} bitmap=${(e3.bitmapMs / FRAMES).toFixed(2)} post=${(e3.postMs / FRAMES).toFixed(2)} ms/f；worker 侧 vf=${(e3.workerVfMs / FRAMES).toFixed(2)} encode=${(e3.workerEncMs / FRAMES).toFixed(2)} ms/f（worker 收到 ${e3.workerFrames}/${FRAMES} 帧）`);

  await browser.close();
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log('探针完成');

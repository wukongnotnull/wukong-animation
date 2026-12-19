// GPU 光栅 × 多 lane 扩展性 vs 软件光栅——决定架构方向的最后一探
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execSync } from 'node:child_process';
import { requireDep } from '../plugin/engine/core/deps.mjs';
const { chromium } = requireDep('playwright');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-gpulanes-'));
fs.writeFileSync(path.join(tmp, 'host.html'), '<html><body></body></html>');
const W = 960, H = 540, FRAMES = 90;

const PAGE = `
window.heavyRenderOn = (ctx, W, H, t) => {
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
  ctx.strokeStyle = 'rgba(20,20,30,0.6)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(W*0.1, H*0.3);
  ctx.bezierCurveTo(W*0.4, H*(0.1+t*0.02), W*0.6, H*0.4, W*0.9, H*0.3); ctx.stroke();
  ctx.shadowBlur = 0;
};
window.renderLoop = async (W, H, nFrames) => {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const enc = new VideoEncoder({ output: () => {}, error: () => {} });
  enc.configure({ codec: 'avc1.640028', width: W, height: H, bitrate: 2000000, avc: { format: 'annexb' } });
  const t0 = performance.now();
  for (let i = 0; i < nFrames; i++) {
    window.heavyRenderOn(ctx, W, H, i / 15);
    const vf = new VideoFrame(cv, { timestamp: i * 66667, duration: 66667 });
    enc.encode(vf, { keyFrame: i === 0 });
    vf.close();
    while (enc.encodeQueueSize > 3) await new Promise((r) => setTimeout(r, 1)));
  }
  await enc.flush();
  return { wallMs: performance.now() - t0 };
};
`;
// fix intentional syntax guard — write corrected page
const PAGE_FIXED = PAGE.replace('setTimeout(r, 1)));', 'setTimeout(r, 1));');

function browserCpu() {
  try {
    const out = execSync(`ps -A -o pcpu,comm | grep -i chromium | awk '{s+=$1} END {print s}'`, { encoding: 'utf8' }).trim();
    return Number(out) || 0;
  } catch { return 0; }
}

async function bench(name, args, lanesList) {
  console.log(`— ${name} —`);
  for (const lanes of lanesList) {
    const browser = await chromium.launch({ args: ['--allow-file-access-from-files', ...args] });
    try {
      const pages = [];
      for (let k = 0; k < lanes; k++) {
        const p = await browser.newPage();
        await p.goto(pathToFileURL(path.join(tmp, 'host.html')).href);
        await p.evaluate(PAGE_FIXED);
        pages.push(p);
      }
      const cpuSamples = [];
      const sampler = setInterval(() => cpuSamples.push(browserCpu()), 200);
      const t0 = Date.now();
      await Promise.all(pages.map((p) => p.evaluate(({ W, H, FRAMES }) => window.renderLoop(W, H, FRAMES), { W, H, FRAMES })));
      const wall = Date.now() - t0;
      clearInterval(sampler);
      const avgCpu = cpuSamples.length ? cpuSamples.reduce((a, b) => a + b, 0) / cpuSamples.length : 0;
      console.log(`${lanes} lanes：wall=${wall}ms 吞吐=${(wall / (lanes * FRAMES)).toFixed(2)}ms/f CPU=${avgCpu.toFixed(0)}%`);
    } finally { await browser.close(); }
  }
}

const SW = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-accelerated-2d-canvas', '--font-render-hinting=none'];
const GPU = ['--use-angle=metal', '--enable-gpu', '--font-render-hinting=none'];
await bench('软件光栅', SW, [1, 4, 6]);
await bench('GPU 光栅(metal)', GPU, [1, 4, 6]);
fs.rmSync(tmp, { recursive: true, force: true });

#!/usr/bin/env node
// 测量 browser 管线逐帧路径：绘制、浏览器内 JPEG/base64、跨进程传输、Node 解码、ffmpeg 写入。
// 生成的是合成 2D 负载，只用于性能归因，不是视觉基准。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { initializeProduction } from '../plugin/engine/core/state.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WKA = path.join(ROOT, 'plugin/engine/bin/wka.mjs');
const TOTAL_KEYS = ['evaluateMs', 'renderMs', 'grabMs', 'transportMs', 'decodeMs', 'ffmpegWriteMs', 'ffmpegEndMs'];
const SHARE_KEYS = ['renderMs', 'grabMs', 'transportMs', 'decodeMs', 'ffmpegWriteMs'];

export function summarizeFrameProfile(profile) {
  if (!Array.isArray(profile?.shots) || !profile.shots.length) throw new Error('profile 里没有测量样本');
  const totals = Object.fromEntries(TOTAL_KEYS.map((key) => [key, 0]));
  let frames = 0;
  let bytes = 0;
  let wallMs = 0;
  for (const shot of profile.shots) {
    if (!Number.isInteger(shot.frames) || shot.frames < 1) throw new Error(`profile shot ${shot.shotId || '?'} frames 无效`);
    frames += shot.frames;
    wallMs += shot.wallMs || 0;
    bytes += (shot.frameBytes || []).reduce((sum, n) => sum + n, 0);
    for (const key of TOTAL_KEYS) {
      const value = shot.totals?.[key] || 0;
      if (!Number.isFinite(value) || value < 0) throw new Error(`profile shot ${shot.shotId || '?'} ${key} 无效`);
      totals[key] += value;
    }
  }
  const perFrameMs = Object.fromEntries(TOTAL_KEYS.map((key) => [key, totals[key] / frames]));
  const framePipelineMs = totals.evaluateMs + totals.decodeMs + totals.ffmpegWriteMs;
  if (framePipelineMs <= 0) throw new Error('profile 逐帧总耗时无效');
  const shares = Object.fromEntries(SHARE_KEYS.map((key) => [key, totals[key] / framePipelineMs]));
  return {
    frames,
    bytes,
    wallMs,
    totals,
    perFrameMs,
    shares,
    framePipelineMs,
    averageFrameBytes: bytes / frames,
    ffmpegEndMsPerFrame: totals.ffmpegEndMs / frames,
  };
}

function parseArgs(argv) {
  const options = { width: 1920, height: 1080, fps: 30, duration: 2, proxy: true, out: null, keep: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const take = () => {
      if (!argv[i + 1] || argv[i + 1].startsWith('--')) throw new Error(`${arg} 缺值`);
      return argv[++i];
    };
    if (arg === '--width') options.width = Number(take());
    else if (arg === '--height') options.height = Number(take());
    else if (arg === '--fps') options.fps = Number(take());
    else if (arg === '--duration') options.duration = Number(take());
    else if (arg === '--out') options.out = take();
    else if (arg === '--native') options.proxy = false;
    else if (arg === '--keep') options.keep = true;
    else throw new Error(`未知参数 ${arg}`);
  }
  for (const key of ['width', 'height', 'fps', 'duration']) {
    if (!Number.isFinite(options[key]) || options[key] <= 0) throw new Error(`${key} 必须是正数`);
  }
  return options;
}

function writeFixture(root, home, options) {
  const dir = fs.mkdtempSync(path.join(root, 'film-'));
  fs.mkdirSync(path.join(home, 'styles', 'bench-frame-transport'), { recursive: true });
  fs.writeFileSync(path.join(home, 'styles', 'bench-frame-transport', 'style.json'), JSON.stringify({
    id: 'bench-frame-transport', name: '帧传输测量', category: 'xinxi', order: 999, engine: '>=0.1.0',
    pipeline: 'browser', kits: {}, fps: options.fps, keywords: ['benchmark'],
  }));
  initializeProduction(dir);
  fs.mkdirSync(path.join(dir, 'shots'));
  fs.writeFileSync(path.join(dir, 'shots/s01.js'), `wk.shot({render(ctx,t,s){
    const g=ctx.createLinearGradient(0,0,s.W,s.H);
    g.addColorStop(0,'#101827');g.addColorStop(1,'#25314a');
    ctx.fillStyle=g;ctx.fillRect(0,0,s.W,s.H);
    for(let i=0;i<160;i++){
      const x=(Math.sin(i*12.9898+t*0.7)*0.5+0.5)*s.W;
      const y=(Math.sin(i*78.233+t*1.1)*0.5+0.5)*s.H;
      const r=(8+(i%17))*s.u;
      ctx.fillStyle='hsla('+((i*29)%360)+',72%,58%,0.42)';
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
      if(i%5===0){ctx.strokeStyle='rgba(255,255,255,0.18)';ctx.lineWidth=2*s.u;ctx.stroke();}
    }
    ctx.strokeStyle='rgba(217,119,87,0.72)';ctx.lineWidth=5*s.u;
    for(let j=0;j<9;j++){
      ctx.beginPath();
      for(let x=0;x<=s.W;x+=12*s.u){
        const y=s.H*(0.18+j*0.08)+Math.sin(x/(90*s.u)+t*2+j)*18*s.u;
        if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.stroke();
    }
    ctx.fillStyle='rgba(255,255,255,0.88)';
    ctx.font=Math.round(34*s.u)+'px sans-serif';
    for(let k=0;k<12;k++)ctx.fillText('FRAME TRANSPORT '+k,40*s.u,(s.H*0.22)+k*46*s.u);
  }});`);
  fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify({
    title: 'bench-frame-transport', style: 'bench-frame-transport', size: [options.width, options.height], fps: options.fps, seed: 1,
    audio: { voice_source: 'none' },
    shots: [{ id: 's01', file: 'shots/s01.js', duration: options.duration }],
  }));
  return dir;
}

function runBenchmark(options) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-frame-bench-'));
  const home = path.join(root, 'home');
  fs.mkdirSync(home, { recursive: true });
  try {
    const dir = writeFixture(root, home, options);
    const profileFile = path.join(root, 'frame-profile.json');
    const env = {
      ...process.env,
      WUKONG_ANIMATION_HOME: home,
      WKA_NO_FONT_DOWNLOAD: '1',
      WKA_WORKERS: '1',
      WKA_FRAME_PROFILE: profileFile,
    };
    const args = ['render', dir, ...(options.proxy ? ['--proxy'] : [])];
    const started = performance.now();
    const result = spawnSync(process.execPath, [WKA, ...args], { encoding: 'utf8', env, timeout: 240_000 });
    const commandWallMs = performance.now() - started;
    if (result.status !== 0) throw new Error(`wka render 失败：${result.stderr || result.stdout}`);
    const profile = JSON.parse(fs.readFileSync(profileFile, 'utf8'));
    const enginePackage = JSON.parse(fs.readFileSync(path.join(ROOT, 'plugin/engine/package.json'), 'utf8'));
    const report = {
      schemaVersion: 1,
      generatedAt: new Date().toISOString(),
      environment: {
        node: process.version,
        platform: process.platform,
        osRelease: os.release(),
        arch: process.arch,
        cpu: os.cpus()[0]?.model,
        cpus: os.cpus().length,
        memoryBytes: os.totalmem(),
        playwright: enginePackage.devDependencies?.playwright || enginePackage.dependencies?.playwright,
      },
      options,
      command: { argv: ['wka', ...args], wallMs: commandWallMs, workers: 1 },
      measurement: summarizeFrameProfile(profile),
      caveats: [
        '单 worker；多 worker 时各镜头耗时可能重叠，不能直接把单帧占比外推为整片吞吐',
        'transportMs 是 page.evaluate 总耗时减去浏览器内 render/grab 的剩余量，包含协议、序列化与调度开销',
        '合成 2D 负载只用于归因，不代表某个正式风格的视觉复杂度',
      ],
    };
    if (options.keep) report.fixture = root;
    return { report, root, stdout: result.stdout, stderr: result.stderr };
  } finally {
    if (!options.keep) fs.rmSync(root, { recursive: true, force: true });
  }
}

function printSummary(report) {
  const m = report.measurement;
  const pct = (key) => `${(m.shares[key] * 100).toFixed(1)}%`;
  console.log(`帧传输测量：${m.frames} 帧，平均每帧 JPEG ${(m.averageFrameBytes / 1024).toFixed(1)} KiB，命令用时 ${(report.command.wallMs / 1000).toFixed(2)}s`);
  console.log(`逐帧路径占比：render ${pct('renderMs')} · grab/toDataURL ${pct('grabMs')} · transport ${pct('transportMs')} · node decode ${pct('decodeMs')} · ffmpeg write ${pct('ffmpegWriteMs')}`);
  console.log(`每帧毫秒：render ${m.perFrameMs.renderMs.toFixed(2)} · grab ${m.perFrameMs.grabMs.toFixed(2)} · transport ${m.perFrameMs.transportMs.toFixed(2)} · decode ${m.perFrameMs.decodeMs.toFixed(2)} · write ${m.perFrameMs.ffmpegWriteMs.toFixed(2)} · end摊销 ${m.ffmpegEndMsPerFrame.toFixed(2)}`);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  try {
    const options = parseArgs(process.argv.slice(2));
    const { report } = runBenchmark(options);
    if (options.out) {
      fs.mkdirSync(path.dirname(path.resolve(options.out)), { recursive: true });
      fs.writeFileSync(options.out, `${JSON.stringify(report, null, 2)}\n`);
      console.log(`报告：${options.out}`);
    }
    printSummary(report);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}

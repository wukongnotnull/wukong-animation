#!/usr/bin/env node
// WebCodecs 原型 paired benchmark：同一负载下 JPEG 路径 vs WebCodecs 路径。
// 负载：合成 2D 场景（bench-frame-transport 同款画法）+ ink-wash 示范片《寒江》片段；
// proxy 与 native 各一组。测量 wall time、逐帧分解（WKA_FRAME_PROFILE）、进程组峰值 RSS/CPU、
// 输出字节/码率、逐镜 PSNR（对 JPEG 路径输出）、色彩元数据。
// 用法：node tools/bench-webcodecs.mjs --out <report.json> [--only synthetic-proxy|synthetic-native|ink-proxy|ink-native]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { initializeProduction } from '../plugin/engine/core/state.mjs';

import { summarizeFrameProfile } from './bench-frame-transport.mjs';

/** 两段视频逐帧 PSNR 的 min/avg（dB）；帧数不同视为完全不一致。与 approval.psnrMin 同实现，但保留全部帧值。 */
export function psnrStats(a, b) {
  const count = (file) => {
    const r = spawnSync('ffprobe', ['-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', file], { encoding: 'utf8' });
    return Number.parseInt(r.stdout, 10);
  };
  if (count(a) !== count(b)) return { min: 0, avg: 0 };
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-psnr-'));
  try {
    const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', path.resolve(a), '-i', path.resolve(b), '-lavfi', 'psnr=stats_file=psnr.log', '-f', 'null', '-'], { cwd: work, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`PSNR 比对失败：${a} ↔ ${b}\n${String(r.stderr).slice(-400)}`);
    const values = fs.readFileSync(path.join(work, 'psnr.log'), 'utf8').split('\n').flatMap((line) => {
      const m = /psnr_avg:(\S+)/.exec(line);
      return m ? [m[1] === 'inf' ? Infinity : Number(m[1])] : [];
    });
    if (!values.length) throw new Error('PSNR 比对没有读到任何帧');
    const finite = values.filter((v) => Number.isFinite(v));
    return {
      min: Math.min(...values),
      avg: finite.length === values.length ? values.reduce((s, v) => s + v, 0) / values.length : Infinity,
    };
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WKA = path.join(ROOT, 'plugin/engine/bin/wka.mjs');
const HANJIANG = path.join(ROOT, 'plugin/skills/ink-wash/examples/hanjiang');

export function parseArgs(argv) {
  const options = { out: null, only: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out') options.out = argv[++i];
    else if (argv[i] === '--only') options.only = argv[++i];
    else throw new Error(`未知参数 ${argv[i]}`);
  }
  return options;
}

/** 合成 fixture：与 bench-frame-transport 相同的 2D 负载画法。 */
export function writeSyntheticFilm(root, home) {
  const dir = fs.mkdtempSync(path.join(root, 'film-synthetic-'));
  fs.mkdirSync(path.join(home, 'styles', 'bench-webcodecs'), { recursive: true });
  fs.writeFileSync(path.join(home, 'styles', 'bench-webcodecs', 'style.json'), JSON.stringify({
    id: 'bench-webcodecs', name: 'WebCodecs 测量', category: 'xinxi', order: 999, engine: '>=0.1.0',
    pipeline: 'browser', kits: {}, fps: 30, keywords: ['benchmark'],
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
    title: 'bench-webcodecs', style: 'bench-webcodecs', size: [1920, 1080], fps: 30, seed: 1,
    audio: { voice_source: 'none' },
    shots: [{ id: 's01', file: 'shots/s01.js', duration: 2 }],
  }));
  return dir;
}

/** ink-wash 示范片《寒江》：新建进度再复制源文件。音频配置剥离（render 不测音频，画面无影响），cues 保留。 */
export function writeInkFilm(root) {
  const dir = fs.mkdtempSync(path.join(root, 'film-ink-'));
  initializeProduction(dir);
  fs.cpSync(HANJIANG, dir, { recursive: true, filter: (f) => !['.wka', '.cache', 'review'].includes(path.basename(f)) });
  const filmFile = path.join(dir, 'film.json');
  const film = JSON.parse(fs.readFileSync(filmFile, 'utf8'));
  film.audio = { voice_source: 'none' };
  fs.writeFileSync(filmFile, JSON.stringify(film, null, 2));
  return dir;
}

/** ps 采样：进程组 RSS 总和（KB）与 CPU 时间总和（秒）。短寿进程会漏，属近似值。 */
export function sampleGroup(pgid) {
  const r = spawnSync('ps', ['-eo', 'pid,pgid,rss,time'], { encoding: 'utf8' });
  if (r.status !== 0) return null;
  let rssKb = 0;
  let cpuSec = 0;
  let procs = 0;
  for (const line of r.stdout.split('\n')) {
    const m = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\S+)\s*$/.exec(line);
    if (!m || Number(m[2]) !== pgid) continue;
    procs += 1;
    rssKb += Number(m[3]);
    const parts = m[4].split(':').map(Number);
    const sec = parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : parts[0] * 60 + parts[1];
    cpuSec += sec;
  }
  return procs ? { rssKb, cpuSec } : null;
}

export function runRender(dir, { proxy, webcodecs, profilePath, extraEnv = {} }) {
  return new Promise((resolve, reject) => {
    const args = [WKA, 'render', dir, ...(proxy ? ['--proxy'] : [])];
    const env = {
      ...process.env,
      WKA_NO_FONT_DOWNLOAD: '1',
      WKA_FRAME_PROFILE: profilePath,
      ...(webcodecs ? { WKA_WEBCODECS: '1' } : {}),
      ...extraEnv,
    };
    const child = spawn(process.execPath, args, { env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => (stdout += d));
    child.stderr.on('data', (d) => (stderr += d));
    const wallStart = performance.now();
    let peakRssKb = 0;
    let lastCpu = 0;
    const timer = setInterval(() => {
      const sample = sampleGroup(child.pid);
      if (sample) {
        peakRssKb = Math.max(peakRssKb, sample.rssKb);
        lastCpu = Math.max(lastCpu, sample.cpuSec);
      }
    }, 100);
    child.on('error', reject);
    child.on('close', (code) => {
      clearInterval(timer);
      const final = sampleGroup(child.pid);
      if (final) {
        peakRssKb = Math.max(peakRssKb, final.rssKb);
        lastCpu = Math.max(lastCpu, final.cpuSec);
      }
      resolve({
        exitCode: code,
        wallMs: performance.now() - wallStart,
        peakRssKb,
        cpuSec: lastCpu,
        stdout,
        stderr,
      });
    });
  });
}

/** manifest 里登记的镜头分段（benchmark 每路径独立片目录，互不混淆）。 */
export function manifestSegments(dir) {
  const file = path.join(dir, '.cache', '16x9', 'manifest.json');
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  return Object.entries(data.shots).map(([key, value]) => ({ key, file: value.file }));
}

export function probeVideo(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries',
    'stream=pix_fmt,color_space,color_range,color_transfer,bit_rate,width,height', '-of', 'json', file], { encoding: 'utf8' });
  if (r.status !== 0) return {};
  return JSON.parse(r.stdout).streams?.[0] || {};
}

async function benchPair(name, makeDir, { proxy, home }) {
  const jpegDir = makeDir();
  const wcDir = makeDir();
  try {
    const jpegProfile = path.join(jpegDir, 'profile.json');
    const wcProfile = path.join(wcDir, 'profile.json');
    const jpeg = await runRender(jpegDir, { proxy, webcodecs: false, profilePath: jpegProfile });
    if (jpeg.exitCode !== 0) throw new Error(`${name} JPEG 渲染失败：${jpeg.stderr.slice(-500)}`);
    const wc = await runRender(wcDir, { proxy, webcodecs: true, profilePath: wcProfile });
    if (wc.exitCode !== 0) throw new Error(`${name} WebCodecs 渲染失败：${wc.stderr.slice(-500)}`);

    const jpegSummary = summarizeFrameProfile(JSON.parse(fs.readFileSync(jpegProfile, 'utf8')));
    const wcShots = JSON.parse(fs.readFileSync(wcProfile, 'utf8'));
    const wcTotals = { frames: 0, wallMs: 0, bytes: 0, totals: {} };
    for (const shot of wcShots.shots) {
      wcTotals.frames += shot.frames;
      wcTotals.wallMs += shot.wallMs;
      wcTotals.bytes += (shot.frameBytes || []).reduce((s, n) => s + n, 0);
      for (const [key, value] of Object.entries(shot.totals)) wcTotals.totals[key] = (wcTotals.totals[key] || 0) + value;
    }

    const jpegSegs = manifestSegments(jpegDir);
    const wcSegs = manifestSegments(wcDir);
    const psnrRows = [];
    const bareKey = (key) => key.replace(/-wc(-\d+)?/, '').replace(/-proxy$/, '');
    for (const js of jpegSegs) {
      const shotId = bareKey(js.key);
      const ws = wcSegs.find((s) => bareKey(s.key) === shotId);
      if (!ws) continue;
      const stats = psnrStats(js.file, ws.file);
      psnrRows.push({ shot: shotId, psnrMinDb: stats.min, psnrAvgDb: stats.avg });
    }
    const probeOf = (segs) => segs.map((s) => ({
      key: s.key,
      bytes: fs.statSync(s.file).size,
      ...probeVideo(s.file),
    }));
    return {
      name,
      proxy,
      jpeg: {
        wallMs: jpeg.wallMs, peakRssKb: jpeg.peakRssKb, cpuSec: jpeg.cpuSec,
        frameProfile: { frames: jpegSummary.frames, wallMs: jpegSummary.wallMs, totals: jpegSummary.totals, perFrameMs: jpegSummary.perFrameMs, shares: jpegSummary.shares, averageFrameBytes: jpegSummary.averageFrameBytes },
        segments: probeOf(jpegSegs),
      },
      webcodecs: {
        wallMs: wc.wallMs, peakRssKb: wc.peakRssKb, cpuSec: wc.cpuSec,
        frameProfile: { frames: wcTotals.frames, wallMs: wcTotals.wallMs, totals: wcTotals.totals, averageChunkBytes: wcTotals.bytes / wcTotals.frames },
        codec: wcShots.shots[0]?.codec, bitrate: wcShots.shots[0]?.bitrate,
        segments: probeOf(wcSegs),
      },
      psnr: psnrRows,
    };
  } finally {
    for (const dir of [jpegDir, wcDir]) fs.rmSync(dir, { recursive: true, force: true });
  }
}

export function environment() {
  const ffmpeg = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' }).stdout?.split('\n')[0] || 'unknown';
  let playwright = 'unknown';
  try {
    playwright = JSON.parse(fs.readFileSync(path.join(ROOT, 'plugin/engine/node_modules/playwright/package.json'), 'utf8')).version;
  } catch { /* 记录 unknown 即可 */ }
  return {
    platform: process.platform, arch: process.arch, node: process.version,
    cpus: os.cpus().length, cpuModel: os.cpus()[0]?.model || 'unknown',
    memoryGb: Math.round(os.totalmem() / 1e9), ffmpeg, playwright,
    userAgentNote: 'headless Chromium（Playwright）',
  };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-wc-bench-'));
  const home = path.join(root, 'home');
  fs.mkdirSync(home, { recursive: true });
  process.env.WUKONG_ANIMATION_HOME = home;
  const workloads = [
    ['synthetic-proxy', () => writeSyntheticFilm(root, home), { proxy: true }],
    ['synthetic-native', () => writeSyntheticFilm(root, home), { proxy: false }],
    ['ink-proxy', () => writeInkFilm(root), { proxy: true }],
    ['ink-native', () => writeInkFilm(root), { proxy: false }],
  ].filter(([name]) => !options.only || options.only === name);
  const results = [];
  for (const [name, makeDir, cfg] of workloads) {
    process.stderr.write(`[bench] ${name} …\n`);
    const row = await benchPair(name, makeDir, { ...cfg, home });
    results.push(row);
    const speedup = row.jpeg.wallMs / row.webcodecs.wallMs;
    process.stderr.write(`[bench] ${name}: jpeg ${(row.jpeg.wallMs / 1000).toFixed(1)}s vs webcodecs ${(row.webcodecs.wallMs / 1000).toFixed(1)}s（${speedup.toFixed(2)}×）\n`);
  }
  const report = { schemaVersion: 1, createdAt: new Date().toISOString(), environment: environment(), workloads: results };
  const json = `${JSON.stringify(report, null, 2)}\n`;
  if (options.out) {
    fs.mkdirSync(path.dirname(path.resolve(options.out)), { recursive: true });
    fs.writeFileSync(options.out, json);
    process.stderr.write(`[bench] 已写出 ${options.out}\n`);
  } else {
    process.stdout.write(json);
  }
  fs.rmSync(root, { recursive: true, force: true });
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

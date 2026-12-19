#!/usr/bin/env node
// proxy/daily workers 梯子测量（issue #203）：2 风格 × 2 编码路径 × workers 1/2/3/4。
// 每次运行用全新片目录副本避免缓存命中；墙钟/进程树峰值 RSS/CPU 由 runRender 采样；
// 分段合并 SHA-256 跨 workers 校验——并行不得改变像素内容。
// spec：docs/wukong-code-project/specs/2026-12-19-1400-videoframe-capture-parallelism-design.md
// 用法：node tools/bench-proxy-workers.mjs --out <report.json> [--only ink-wash] [--path webcodecs|jpeg]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { initializeProduction } from '../plugin/engine/core/state.mjs';
import { runRender, manifestSegments } from './bench-webcodecs.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const STYLES = ['ink-wash', 'cyber-hud'];
export const LADDER = [1, 2, 3, 4];
export const PATHS = ['webcodecs', 'jpeg'];

function parseArgs(argv) {
  const options = { out: null, only: null, path: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out') options.out = argv[++i];
    else if (argv[i] === '--only') options.only = argv[++i];
    else if (argv[i] === '--path') options.path = argv[++i];
    else throw new Error(`未知参数 ${argv[i]}`);
  }
  if (!options.out) throw new Error('缺少 --out <report.json>');
  return options;
}

/** 复制示范片前 n 镜到指定目录的副本（每次运行独立目录，杜绝缓存复用）。 */
export function writeExcerptCopy(root, styleId, shots) {
  const examples = path.join(ROOT, 'plugin/skills', styleId, 'examples');
  const films = fs.readdirSync(examples).filter((d) => fs.existsSync(path.join(examples, d, 'film.json')));
  if (!films.length) throw new Error(`${styleId} 没有示范片`);
  const lengthOf = (d) => JSON.parse(fs.readFileSync(path.join(examples, d, 'film.json'), 'utf8')).shots.reduce((t, s) => t + s.duration, 0);
  const name = films.reduce((a, b) => (lengthOf(b) < lengthOf(a) ? b : a));
  const dir = fs.mkdtempSync(path.join(root, `film-${styleId}-`));
  initializeProduction(dir);
  fs.cpSync(path.join(examples, name), dir, { recursive: true, filter: (f) => !['.wka', '.cache', 'review'].includes(path.basename(f)) });
  const filmFile = path.join(dir, 'film.json');
  const film = JSON.parse(fs.readFileSync(filmFile, 'utf8'));
  film.shots = film.shots.slice(0, Math.min(shots, film.shots.length));
  film.audio = { voice_source: 'none' };
  fs.writeFileSync(filmFile, JSON.stringify(film, null, 2));
  return { dir, shotCount: film.shots.length, name };
}

/** 分段解码像素合并哈希：ffmpeg 解到 RGB 再哈希——openh264 码流非图像 NAL 单元
 * 含运行时元数据（同尺寸同解码像素但字节不同，2026-12-19 分层实验），容器/裸流字节
 * 对比会假报警；解码像素才是「并行不改变内容」的语义判据。 */
function segmentsSha(dir, work) {
  const hash = crypto.createHash('sha256');
  const segments = manifestSegments(dir).sort((a, b) => a.key.localeCompare(b.key));
  let frames = 0;
  for (const [i, seg] of segments.entries()) {
    const pattern = path.join(work, `s${i}-%05d.ppm`);
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-i', seg.file, '-pix_fmt', 'rgb24', pattern], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`解码失败：${seg.file}`);
    hash.update(seg.key);
    for (const f of fs.readdirSync(work).filter((x) => x.startsWith(`s${i}-`)).sort()) {
      hash.update(fs.readFileSync(path.join(work, f)));
      fs.unlinkSync(path.join(work, f));
      frames += 1;
    }
  }
  return { sha: hash.digest('hex'), count: segments.length, frames };
}

async function benchOne(root, styleId, codecPath, workers, shots) {
  const { dir, shotCount } = writeExcerptCopy(root, styleId, shots);
  try {
    const profilePath = path.join(dir, 'profile.json');
    const extraEnv = { WKA_WORKERS: String(workers) };
    if (codecPath === 'jpeg') extraEnv.WKA_WEBCODECS = '0';
    const r = await runRender(dir, { proxy: true, webcodecs: codecPath !== 'jpeg', profilePath, extraEnv });
    if (r.exitCode !== 0) throw new Error(`${styleId}/${codecPath}/w${workers} 渲染失败：${r.stderr.slice(-400)}`);
    const work = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-wbench-dec-'));
    let seg;
    try {
      seg = segmentsSha(dir, work);
    } finally {
      fs.rmSync(work, { recursive: true, force: true });
    }
    return {
      style: styleId, codecPath, workers, shotCount,
      wallMs: Math.round(r.wallMs), peakRssMb: +(r.peakRssKb / 1024).toFixed(0), cpuSec: +r.cpuSec.toFixed(1),
      sha: seg.sha, segments: seg.count, frames: seg.frames,
    };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const styles = options.only ? [options.only] : STYLES;
  const paths = options.path ? [options.path] : PATHS;
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-workers-bench-'));
  const results = [];
  try {
    for (const styleId of styles) {
      // 热身一次（字体/浏览器首启），结果丢弃
      console.error(`[bench] ${styleId} 热身…`);
      await benchOne(root, styleId, 'webcodecs', 1, 4);
      for (const codecPath of paths) {
        for (const workers of LADDER) {
          console.error(`[bench] ${styleId}/${codecPath}/workers=${workers}…`);
          const row = await benchOne(root, styleId, codecPath, workers, 4);
          results.push(row);
          console.error(`  wall ${(row.wallMs / 1000).toFixed(1)}s rss ${row.peakRssMb}MB cpu ${row.cpuSec}s sha ${row.sha.slice(0, 12)}`);
        }
      }
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
  // 确定性校验：同风格同路径跨 workers 的 sha 必须一致
  const determinism = [];
  for (const styleId of styles) {
    for (const codecPath of paths) {
      const shas = new Set(results.filter((r) => r.style === styleId && r.codecPath === codecPath).map((r) => r.sha));
      determinism.push({ style: styleId, codecPath, consistent: shas.size === 1, variants: shas.size });
    }
  }
  const report = {
    schemaVersion: 1,
    createdAt: new Date().toISOString(),
    machine: `${os.machine()} ${os.cpus().length}cpus ${(os.totalmem() / 2 ** 30).toFixed(0)}GB`,
    results,
    determinism,
  };
  fs.mkdirSync(path.dirname(path.resolve(options.out)), { recursive: true });
  fs.writeFileSync(options.out, `${JSON.stringify(report, null, 2)}\n`);
  console.log(`\n写出 ${options.out}`);
  console.log('确定性：', determinism.map((d) => `${d.style}/${d.codecPath} ${d.consistent ? '一致' : `不一致(${d.variants}种)`}`).join('；'));
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}

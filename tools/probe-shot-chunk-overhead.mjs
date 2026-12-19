#!/usr/bin/env node
// 镜内分段并行·chunk 固定开销实测（issue #205 任务 1）。
// 方法：固定总帧数、变化镜头数 → 回归每镜固定开销 H；固定镜头数、变化时长 → 每帧成本 F。
// 串行 WKA_WORKERS=1 渲染，「渲染 N 个镜头用时」即 renderShots wall = CONST + S·H + F·N。
// chunk 工作项与镜头项执行同一组操作（openPage+loadShot+init+渲染+收尾），H_chunk ≈ H_shot。
// 用法：node tools/probe-shot-chunk-overhead.mjs --out <report.json> [--path webcodecs|jpeg|both]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { initializeProduction } from '../plugin/engine/core/state.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WKA = path.join(ROOT, 'plugin/engine/bin/wka.mjs');
const EXAMPLE = path.join(ROOT, 'plugin/skills/ink-wash/examples/hanjiang');

// 变体设计：proxy 15fps，12s = 180 帧
// shots-count sweep @180f：[12] [6,6] [4,4,4] [2×6]；duration sweep @1 shot：[6] [12] [24]
const VARIANTS = [
  { tag: 's1-d12', shots: [{ file: 's01', duration: 12 }] },
  { tag: 's1-d6', shots: [{ file: 's01', duration: 6 }] },
  { tag: 's1-d24', shots: [{ file: 's01', duration: 24 }] },
  { tag: 's2-d6x2', shots: [{ file: 's01', duration: 6 }, { file: 's02', duration: 6 }] },
  { tag: 's3-d4x3', shots: [{ file: 's01', duration: 4 }, { file: 's02', duration: 4 }, { file: 's03', duration: 4 }] },
  { tag: 's6-d2x6', shots: [1, 2, 3, 1, 2, 3].map((n) => ({ file: `s0${n}`, duration: 2 })) },
];

function parseArgs(argv) {
  const options = { out: null, path: 'both' };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out') options.out = argv[++i];
    else if (argv[i] === '--path') options.path = argv[++i];
    else throw new Error(`未知参数 ${argv[i]}`);
  }
  if (!options.out) throw new Error('缺少 --out <report.json>');
  if (!['webcodecs', 'jpeg', 'both'].includes(options.path)) throw new Error('--path 须为 webcodecs|jpeg|both');
  return options;
}

/** 复制 hanjiang 并改写镜头列表（时长/数量可控），audio 关掉避免 soundtrack 阶段。 */
function makeVariant(root, spec) {
  const dir = fs.mkdtempSync(path.join(root, `chunk-oh-${spec.tag}-`));
  initializeProduction(dir);
  fs.cpSync(EXAMPLE, dir, { recursive: true, filter: (f) => !['.wka', '.cache', 'review'].includes(path.basename(f)) });
  const filmFile = path.join(dir, 'film.json');
  const film = JSON.parse(fs.readFileSync(filmFile, 'utf8'));
  const byFile = new Map(film.shots.map((s) => [s.file, s]));
  film.shots = spec.shots.map((s, i) => ({
    ...(byFile.get(`shots/${s.file}.js`) ?? {}),
    id: s.id ?? `s${String(i + 1).padStart(2, '0')}`,
    file: `shots/${s.file}.js`,
    duration: s.duration,
  }));
  film.audio = { voice_source: 'none' };
  fs.writeFileSync(filmFile, JSON.stringify(film, null, 2));
  return dir;
}

/** 跑 wka render --proxy（串行），解析 renderShots wall；返回 {wallMs, shots, frames, stdout} */
function measure(dir, { webcodecs }) {
  const env = { ...process.env, WKA_NO_FONT_DOWNLOAD: '1', WKA_WORKERS: '1' };
  if (webcodecs) env.WKA_WEBCODECS = '1';
  else env.WKA_WEBCODECS = '0';
  const t0 = performance.now();
  const r = spawnSync(process.execPath, [WKA, 'render', dir, '--proxy'], { env, encoding: 'utf8', timeout: 300_000 });
  const totalWallMs = performance.now() - t0;
  if (r.status !== 0) throw new Error(`render 失败(${webcodecs ? 'wc' : 'jpeg'}): ${r.stderr?.slice(-800)}`);
  const m = /渲染 (\d+) 个镜头用时 ([\d.]+)s/.exec(r.stdout);
  if (!m) throw new Error(`未解析到渲染用时：\n${r.stdout.slice(-1500)}`);
  const film = JSON.parse(fs.readFileSync(path.join(dir, 'film.json'), 'utf8'));
  const fps = Math.min(15, film.fps); // outputFps：proxy = min(15, native)
  const frames = film.shots.reduce((t, s) => t + Math.round(s.duration * fps), 0);
  return { renderWallMs: Number(m[2]) * 1000, shotCount: Number(m[1]), frames, totalWallMs, codec: webcodecs ? 'webcodecs' : 'jpeg' };
}

function linreg(points) {
  // points: [{x, y}] → {slope, intercept}
  const n = points.length;
  const sx = points.reduce((a, p) => a + p.x, 0);
  const sy = points.reduce((a, p) => a + p.y, 0);
  const sxx = points.reduce((a, p) => a + p.x * p.x, 0);
  const sxy = points.reduce((a, p) => a + p.x * p.y, 0);
  const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  return { slope, intercept: (sy - slope * sx) / n };
}

const options = parseArgs(process.argv.slice(2));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-chunk-oh-'));
const paths = options.path === 'both' ? ['webcodecs', 'jpeg'] : [options.path];
const results = [];
try {
  for (const codecPath of paths) {
    const webcodecs = codecPath === 'webcodecs';
    for (const spec of VARIANTS) {
      const dir = makeVariant(tmp, spec);
      const r = measure(dir, { webcodecs });
      results.push({ variant: spec.tag, shotCount: spec.shots.length, ...r });
      console.log(`${codecPath} ${spec.tag}: shots=${r.shotCount} frames=${r.frames} renderWall=${(r.renderWallMs / 1000).toFixed(2)}s total=${(r.totalWallMs / 1000).toFixed(2)}s`);
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

const report = { schemaVersion: 1, createdAt: new Date().toISOString(), machine: `${os.arch()} ${os.cpus().length}cpus`, variants: VARIANTS.map((v) => v.tag), results };
// 回归分析：shot-count sweep（180f 固定）→ 每镜固定开销 H；duration sweep（1 镜）→ 每帧 F
for (const codec of ['webcodecs', 'jpeg']) {
  const rows = results.filter((r) => r.codec === codec);
  if (!rows.length) continue;
  const sweep = rows.filter((r) => r.frames === 180 && r.codec === codec)
    .map((r) => ({ x: r.shotCount, y: r.renderWallMs }));
  const dur = rows.filter((r) => r.shotCount === 1 && r.codec === codec)
    .map((r) => ({ x: r.frames, y: r.renderWallMs }));
  report[codec] = {
    perShotOverheadMs: sweep.length > 1 ? linreg(sweep).slope : null,
    perFrameMs: dur.length > 1 ? linreg(dur).slope : null,
    shotCountSweep: sweep,
    durationSweep: dur,
  };
  console.log(`${codec}: H≈${report[codec].perShotOverheadMs?.toFixed(0)}ms/镜 F≈${report[codec].perFrameMs?.toFixed(1)}ms/帧`);
}
fs.mkdirSync(path.dirname(options.out), { recursive: true });
fs.writeFileSync(options.out, JSON.stringify(report, null, 2));
console.log(`报告 → ${options.out}`);

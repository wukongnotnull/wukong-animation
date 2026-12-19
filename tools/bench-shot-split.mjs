#!/usr/bin/env node
// 镜内分段并行梯子测量（issue #205 任务 3）：3 种负载 × workers × split on/off。
// 负载：A=单镜 12s（180f，最坏长尾）、B=[12,4,4]s 不均匀少镜、C=[8,8,8]s 均匀中镜。
// proxy 渲染、WebCodecs 默认路径；墙钟/峰值 RSS/CPU 由 runRender 采样，
// 「渲染 N 个镜头用时」解析 renderShots 内部墙钟。每运行全新片目录避免缓存。
// 用法：node tools/bench-shot-split.mjs --out <report.json>
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initializeProduction } from '../plugin/engine/core/state.mjs';
import { runRender } from './bench-webcodecs.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXAMPLE = path.join(ROOT, 'plugin/skills/ink-wash/examples/hanjiang');

const LOADS = {
  'A-single-12s': [{ file: 's01', duration: 12 }],
  'B-mixed-12-4-4': [{ file: 's01', duration: 12 }, { file: 's02', duration: 4 }, { file: 's03', duration: 4 }],
  'C-uniform-8s': [{ file: 's01', duration: 8 }, { file: 's02', duration: 8 }, { file: 's03', duration: 8 }],
};
const WORKERS = [1, 2, 3];

function parseArgs(argv) {
  const options = { out: null };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--out') options.out = argv[++i];
    else throw new Error(`未知参数 ${argv[i]}`);
  }
  if (!options.out) throw new Error('缺少 --out <report.json>');
  return options;
}

function makeFilm(root, spec) {
  const dir = fs.mkdtempSync(path.join(root, 'film-split-'));
  initializeProduction(dir);
  fs.cpSync(EXAMPLE, dir, { recursive: true, filter: (f) => !['.wka', '.cache', 'review'].includes(path.basename(f)) });
  const filmFile = path.join(dir, 'film.json');
  const film = JSON.parse(fs.readFileSync(filmFile, 'utf8'));
  const byFile = new Map(film.shots.map((s) => [s.file, s]));
  film.shots = spec.map((s, i) => ({
    ...(byFile.get(`shots/${s.file}.js`) ?? {}),
    id: `s${String(i + 1).padStart(2, '0')}`,
    file: `shots/${s.file}.js`,
    duration: s.duration,
  }));
  film.audio = { voice_source: 'none' };
  fs.writeFileSync(filmFile, JSON.stringify(film, null, 2));
  return dir;
}

const options = parseArgs(process.argv.slice(2));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-split-bench-'));
const results = [];
try {
  for (const [load, spec] of Object.entries(LOADS)) {
    for (const workers of WORKERS) {
      // workers=1 时 split 必然不生效（planShotChunks 返回 null），只跑一次
      const splits = workers === 1 ? [true] : [false, true];
      for (const split of splits) {
        const dir = makeFilm(tmp, spec);
        const profilePath = path.join(dir, 'frame-profile.json');
        const r = await runRender(dir, {
          proxy: true,
          webcodecs: true,
          profilePath,
          extraEnv: { WKA_WORKERS: String(workers), ...(split ? {} : { WKA_SHOT_SPLIT: '0' }) },
        });
        if (r.exitCode !== 0) throw new Error(`${load} w${workers} split=${split} 失败：${r.stderr?.slice(-500)}`);
        const m = /渲染 \d+ 个镜头用时 ([\d.]+)s/.exec(r.stdout);
        const splitLogs = (r.stdout.match(/分 \d+ 段并行渲染/g) ?? []).length;
        results.push({
          load, workers, split,
          wallMs: Math.round(r.wallMs),
          renderShotsMs: m ? Math.round(Number(m[1]) * 1000) : null,
          peakRssMb: Math.round(r.peakRssKb / 1024),
          cpuSec: Number(r.cpuSec.toFixed(1)),
          splitShots: splitLogs,
        });
        console.log(`${load} w${workers} split=${split}: wall=${(r.wallMs / 1000).toFixed(2)}s renderShots=${m ? m[1] + 's' : '?'} rss=${Math.round(r.peakRssKb / 1024)}MB splitShots=${splitLogs}`);
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
const report = { schemaVersion: 1, createdAt: new Date().toISOString(), machine: `${os.arch()} ${os.cpus().length}cpus`, results };
fs.mkdirSync(path.dirname(options.out), { recursive: true });
fs.writeFileSync(options.out, JSON.stringify(report, null, 2));
console.log(`报告 → ${options.out}`);

#!/usr/bin/env node
// 渲染相位成本测量（issue #209）：ink-wash 示范片两种场景的 wall+相位分解。
// 用法：node tools/measure-render-phases.mjs [cold|iteration]（默认 cold）
//   cold      —— 全新影片 force 全冷渲染（含字体子集化一次性成本）
//   iteration —— 暖缓存下单镜迭代重渲（用户日常场景）
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { initializeProduction } from '../plugin/engine/core/state.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXAMPLE = path.join(ROOT, 'plugin/skills/ink-wash/examples/hanjiang');
const cli = path.join(ROOT, 'plugin', 'engine', 'bin', 'wka.mjs');
const mode = process.argv[2] || 'cold';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-phase-'));
const film = path.join(tmp, 'film');
fs.mkdirSync(film, { recursive: true });
initializeProduction(film);
fs.cpSync(EXAMPLE, film, { recursive: true, filter: (f) => !['.wka', '.cache', 'review'].includes(path.basename(f)) });
const env = { ...process.env, WKA_PHASE_TIMING_FILE: path.join(tmp, 'phases.json') };
for (const step of ['music', 'soundtrack']) {
  const s = spawnSync('node', [cli, step, film], { cwd: film, encoding: 'utf8', timeout: 120000, env });
  if (s.status !== 0) { console.error(step + ' 失败'); process.exit(1); }
}

let wallArgs = ['render', film, '--proxy', '--force'];
if (mode === 'iteration') {
  spawnSync('node', [cli, 'render', film, '--proxy'], { cwd: film, encoding: 'utf8', timeout: 120000, env });
  const s01 = path.join(film, 'shots', 's01.js');
  fs.writeFileSync(s01, fs.readFileSync(s01, 'utf8') + '\n// iteration edit\n');
  wallArgs = ['render', film, '--proxy'];
}

const t0 = Date.now();
const r = spawnSync('node', wallArgs, { cwd: film, encoding: 'utf8', timeout: 120000, env });
const wall = Date.now() - t0;
console.log(`${mode} wall: ${(wall / 1000).toFixed(2)}s（node 启动到退出）`);
if (r.status !== 0) { console.error('渲染失败:', (r.stderr || '').slice(-300)); process.exit(1); }
if (fs.existsSync(path.join(tmp, 'phases.json'))) {
  const phases = JSON.parse(fs.readFileSync(path.join(tmp, 'phases.json'), 'utf8'));
  const agg = {};
  for (const p of phases) {
    const key = p.name.split('#')[0];
    agg[key] = agg[key] || { total: 0, count: 0 };
    agg[key].total += p.ms; agg[key].count++;
  }
  for (const [k, v] of Object.entries(agg)) console.log(`  ${k}: ${v.total.toFixed(0)}ms${v.count > 1 ? `（×${v.count}）` : ''}`);
}
fs.rmSync(tmp, { recursive: true, force: true });

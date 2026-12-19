// 相位测量：ink-wash force 渲染，WKA_PHASE_TIMING_FILE 输出
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { initializeProduction } from '../plugin/engine/core/state.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXAMPLE = path.join(ROOT, 'plugin/skills/ink-wash/examples/hanjiang');
const cli = path.join(ROOT, 'plugin', 'engine', 'bin', 'wka.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-phase-'));
const film = path.join(tmp, 'film');
fs.mkdirSync(film, { recursive: true });
initializeProduction(film);
fs.cpSync(EXAMPLE, film, { recursive: true, filter: (f) => !['.wka', '.cache', 'review'].includes(path.basename(f)) });
for (const step of ['music', 'soundtrack']) {
  const s = spawnSync('node', [cli, step, film], { cwd: film, encoding: 'utf8', timeout: 120000 });
  if (s.status !== 0) { console.log(step + ' 失败'); process.exit(1); }
}
const phaseFile = path.join(tmp, 'phases.json');
const t0 = Date.now();
const r = spawnSync('node', [cli, 'render', film, '--proxy', '--force'], {
  cwd: film, encoding: 'utf8', timeout: 120000,
  env: { ...process.env, WKA_PHASE_TIMING: '0', WKA_PHASE_TIMING_FILE: phaseFile },
});
const wall = Date.now() - t0;
console.log(`总 wall ${(wall / 1000).toFixed(2)}s（含 node 启动与小样 mux）`);
if (fs.existsSync(phaseFile)) {
  const phases = JSON.parse(fs.readFileSync(phaseFile, 'utf8'));
  const agg = {};
  for (const p of phases) {
    const key = p.name.split('#')[0];
    agg[key] = agg[key] || { total: 0, count: 0 };
    agg[key].total += p.ms; agg[key].count++;
  }
  console.log('— 相位分解 —');
  for (const [k, v] of Object.entries(agg)) {
    console.log(`  ${k}: ${v.total.toFixed(0)}ms${v.count > 1 ? `（${v.count} 次，均值 ${(v.total / v.count).toFixed(0)}）` : ''}`);
  }
} else console.log('相位文件未生成', (r.stderr || '').slice(-200));
fs.rmSync(tmp, { recursive: true, force: true });

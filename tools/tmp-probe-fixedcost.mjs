// 固定成本相位分解：逐行时间戳捕获 render 全流程
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { initializeProduction } from '../plugin/engine/core/state.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXAMPLE = path.join(ROOT, 'plugin/skills/ink-wash/examples/hanjiang');
const cli = path.join(ROOT, 'plugin', 'engine', 'bin', 'wka.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-fixed-'));
const film = path.join(tmp, 'film');
fs.mkdirSync(film, { recursive: true });
initializeProduction(film);
fs.cpSync(EXAMPLE, film, { recursive: true, filter: (f) => !['.wka', '.cache', 'review'].includes(path.basename(f)) });

for (const step of ['music', 'soundtrack']) {
  const s = spawnSync('node', [cli, step, film], { cwd: film, encoding: 'utf8', timeout: 120000 });
  if (s.status !== 0) { console.log(step + ' 失败:', (s.stderr || '').slice(-200)); process.exit(1); }
}

const lines = [];
const t0 = Date.now();
const child = spawn('node', [cli, 'render', film, '--proxy', '--force'], { cwd: film });
let buf = '';
child.stdout.on('data', (d) => {
  buf += d;
  const parts = buf.split('\n');
  buf = parts.pop();
  for (const p of parts) if (p.trim()) lines.push({ t: Date.now() - t0, line: p });
});
child.stderr.on('data', (d) => { /* 忽略 */ });
await new Promise((resolve) => child.on('close', resolve));
const total = Date.now() - t0;
console.log(`=== 总 wall ${(total / 1000).toFixed(2)}s（node 启动到退出）===`);
let prev = 0;
for (const { t, line } of lines) {
  console.log(`+${String(t).padStart(5)}ms (Δ${String(t - prev).padStart(4)}) ${line.slice(0, 90)}`);
  prev = t;
}
fs.rmSync(tmp, { recursive: true, force: true });

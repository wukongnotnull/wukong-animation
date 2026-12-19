import fs from 'node:fs';

// 渲染相位计时仪器（issue #209）：WKA_PHASE_TIMING=1 时记录关键相位耗时，
// 进程退出前汇总到 stderr（或 WKA_PHASE_TIMING_FILE 指定的文件）。零行为变化。
const enabled = process.env.WKA_PHASE_TIMING === '1' || Boolean(process.env.WKA_PHASE_TIMING_FILE);
const records = [];
const open = new Map();

export function phaseStart(name) {
  if (!enabled) return;
  open.set(name, performance.now());
}

export function phaseEnd(name) {
  if (!enabled) return;
  const start = open.get(name);
  if (start == null) return;
  open.delete(name);
  records.push({ name, ms: performance.now() - start });
}

export function phaseMark(name, ms) {
  if (!enabled) return;
  records.push({ name, ms });
}

export function phaseSummary() {
  return records.slice();
}

if (enabled) {
  process.on('exit', () => {
    const out = records.map((r) => `  [phase] ${r.name}: ${r.ms.toFixed(0)}ms`).join('\n');
    const file = process.env.WKA_PHASE_TIMING_FILE;
    if (file) {
      try {
        fs.writeFileSync(file, JSON.stringify(records, null, 1));
      } catch { /* 测量仪器失败不影响生产 */ }
    }
    if (out) process.stderr.write(`[phase-timing]\n${out}\n`);
  });
}

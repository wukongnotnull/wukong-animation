#!/usr/bin/env node
// WebCodecs 跨平台矩阵探针（issue #200）：分阶段自诊断，硬超时自保——
// CI 挂起时日志能精确定位死在哪个阶段，而不是无声超时。
// 阶段：1) codec 支持探测 2) 真实 strict 渲染 10 帧 3) ffprobe 产物校验。
// 用法：node tools/probe-webcodecs.mjs；退出码 0=全链路可用，1=不支持或失败。
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { initializeProduction } from '../plugin/engine/core/state.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WKA = path.join(ROOT, 'plugin/engine/bin/wka.mjs');
const HARD_TIMEOUT_MS = 120_000;

const timer = setTimeout(() => {
  console.error(`[probe] 硬超时 ${HARD_TIMEOUT_MS / 1000}s 触发——进程在此之前未能退出，最后完成的阶段见上方日志`);
  process.exit(2);
}, HARD_TIMEOUT_MS);

const stage = (msg) => console.log(`[probe] ${msg}`);

async function main() {
  stage(`平台 ${process.platform}/${process.arch}，Node ${process.version}`);

  // 阶段 1：codec 探测（不经渲染，直接问浏览器）
  const { probeWebCodecsAvailability } = await import('../plugin/engine/pipelines/browser/index.mjs');
  const codec = await probeWebCodecsAvailability();
  if (!codec) {
    stage('阶段1失败：浏览器不支持 WebCodecs H.264 annexb（lenient 语义下此平台将回退 JPEG）');
    process.exit(1);
  }
  stage(`阶段1通过：codec 可用（${codec}）`);

  // 阶段 2：真实 strict 渲染（10 帧小片）
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wka-probe-'));
  try {
    initializeProduction(dir);
    fs.mkdirSync(path.join(dir, 'shots'));
    fs.writeFileSync(path.join(dir, 'shots/s01.js'), "wk.shot({ render(ctx, t, s) { ctx.fillStyle = '#2A4B6E'; ctx.fillRect(0, 0, s.W, s.H); ctx.fillStyle = '#D97757'; ctx.fillRect((t/s.T)*s.W*0.8, 40, 30, 30); } });\n");
    fs.writeFileSync(path.join(dir, 'film.json'), JSON.stringify({
      title: 'wc-probe', style: 'ink-wash', size: [320, 180], fps: 10, seed: 1,
      shots: [{ id: 's01', file: 'shots/s01.js', duration: 1 }],
    }));
    stage('阶段2开始：strict 渲染 10 帧…');
    const r = spawnSync(process.execPath, [WKA, 'render', dir], {
      encoding: 'utf8',
      timeout: 90_000,
      env: { ...process.env, WKA_WEBCODECS: 'strict', WKA_NO_FONT_DOWNLOAD: '1', WKA_WORKERS: '1' },
    });
    if (r.error?.code === 'ETIMEDOUT' || r.status === null) {
      stage('阶段2失败：渲染 90s 未结束（编码器/flush 疑似挂起）');
      process.exit(1);
    }
    if (r.status !== 0) {
      stage(`阶段2失败：渲染退出码 ${r.status}\n${String(r.stderr).slice(-400)}`);
      process.exit(1);
    }
    stage('阶段2通过：strict 渲染完成');

    // 阶段 3：产物校验
    const segDir = path.join(dir, '.cache', '16x9', 'segments');
    const seg = fs.readdirSync(segDir).find((f) => f.endsWith('.mp4'));
    if (!seg) {
      stage('阶段3失败：没有产出分段');
      process.exit(1);
    }
    const probe = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-count_frames', '-show_entries', 'stream=codec_name,nb_read_frames', '-of', 'csv=p=0', path.join(segDir, seg)], { encoding: 'utf8' });
    stage(`阶段3：产物 ${probe.stdout.trim()}`);
    if (!/^h264,10/.test(probe.stdout.trim())) {
      stage(`阶段3失败：产物不是 h264/10帧：${probe.stdout} ${probe.stderr}`);
      process.exit(1);
    }
    stage('阶段3通过：产物合法。此平台 WebCodecs 全链路可用');
    process.exit(0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

main().catch((e) => {
  stage(`未捕获异常：${e.message}`);
  process.exit(1);
});

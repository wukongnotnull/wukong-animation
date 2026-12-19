// 镜内分段并行：chunk 切分纯逻辑（issue #205）。
// 策略（spec 2026-12-19-1500）：workers>1 且 frames>TARGET 才分；
// TARGET=max(45,4fps)、MIN=max(30,2fps)、K≤workers；均分且 Σ=frames。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planShotChunks } from '../../plugin/engine/pipelines/browser/shot-chunks.mjs';

const sum = (chunks) => chunks.reduce((t, c) => t + c.count, 0);

test('workers=1 或未超目标帧数不分割', () => {
  assert.equal(planShotChunks(360, { workers: 1, fps: 15 }), null);
  assert.equal(planShotChunks(60, { workers: 4, fps: 15 }), null); // TARGET=60，等于不大于
  assert.equal(planShotChunks(59, { workers: 4, fps: 15 }), null);
  assert.equal(planShotChunks(30, { workers: 4, fps: 10 }), null); // TARGET=45
});

test('WKA_SHOT_SPLIT=0 关闭分割', () => {
  assert.equal(planShotChunks(360, { workers: 4, fps: 15, env: { WKA_SHOT_SPLIT: '0' } }), null);
  assert.notEqual(planShotChunks(360, { workers: 4, fps: 15, env: {} }), null);
  assert.notEqual(planShotChunks(360, { workers: 4, fps: 15, env: { WKA_SHOT_SPLIT: '1' } }), null);
});

test('均分且总和精确：余数分给前面的 chunk', () => {
  // 180f@15fps TARGET=60 → ceil=3, MIN=30 floor(180/30)=6, workers=4 → K=3 → 60/60/60
  const chunks = planShotChunks(180, { workers: 4, fps: 15 });
  assert.equal(chunks.length, 3);
  assert.deepEqual(chunks.map((c) => c.count), [60, 60, 60]);
  assert.deepEqual(chunks.map((c) => c.start), [0, 60, 120]);
  assert.equal(sum(chunks), 180);

  // 200f → ceil(200/60)=4, K=min(4,4,floor(200/30)=6)=4 → 50/50/50/50
  const c4 = planShotChunks(200, { workers: 4, fps: 15 });
  assert.equal(c4.length, 4);
  assert.equal(sum(c4), 200);
  assert.deepEqual(c4.map((c) => c.count), [50, 50, 50, 50]);

  // 185f K=4? ceil(185/60)=4 → 46+46+47+46 分配方式：base=46 rem=1 → [47,46,46,46]
  const c185 = planShotChunks(185, { workers: 4, fps: 15 });
  assert.equal(c185.length, 4);
  assert.equal(sum(c185), 185);
  assert.deepEqual(c185.map((c) => c.count), [47, 46, 46, 46]);
  assert.deepEqual(c185.map((c) => c.start), [0, 47, 93, 139]);
});

test('K 上限受 workers 与 MIN_CHUNK 约束', () => {
  // 360f@15fps：ceil(360/60)=6，但 workers=3 → K=3 → 120/120/120
  const w3 = planShotChunks(360, { workers: 3, fps: 15 });
  assert.equal(w3.length, 3);
  assert.deepEqual(w3.map((c) => c.count), [120, 120, 120]);

  // 100f@15fps：ceil(100/60)=2, floor(100/30)=3 → K=2 → 50/50
  const c100 = planShotChunks(100, { workers: 8, fps: 15 });
  assert.equal(c100.length, 2);
  assert.deepEqual(c100.map((c) => c.count), [50, 50]);

  // MIN 约束：70f@15fps ceil(70/60)=2, floor(70/30)=2 → K=2 → 35/35
  const c70 = planShotChunks(70, { workers: 8, fps: 15 });
  assert.equal(c70.length, 2);
  assert.equal(sum(c70), 70);
});

test('native fps=30 阈值同比例放大', () => {
  // TARGET=max(45,120)=120, MIN=max(30,60)=60
  assert.equal(planShotChunks(120, { workers: 4, fps: 30 }), null);
  const chunks = planShotChunks(300, { workers: 4, fps: 30 });
  // ceil(300/120)=3, floor(300/60)=5, workers=4 → K=3 → 100/100/100
  assert.equal(chunks.length, 3);
  assert.deepEqual(chunks.map((c) => c.count), [100, 100, 100]);
});

test('splitEligible：镜头数<workers 全 eligible；饱和时仅 >2×中位数长尾', async () => {
  const { splitEligible } = await import('../../plugin/engine/pipelines/browser/shot-chunks.mjs');
  // 镜头数 < workers：有空闲容量，全部 eligible
  assert.equal(splitEligible(200, [200, 60], 3), true);
  assert.equal(splitEligible(60, [200, 60], 3), true);
  // 饱和（镜头数 ≥ workers）：均匀队列无人 eligible
  assert.equal(splitEligible(120, [120, 120, 120, 120], 3), false);
  assert.equal(splitEligible(120, [120, 120, 120], 3), false);
  // 饱和但存在长尾：仅长尾 eligible
  const frames = [180, 60, 60, 60];
  assert.equal(splitEligible(180, frames, 3), true);   // 180 > 2×60
  assert.equal(splitEligible(60, frames, 3), false);   // 60 不 >120（且自身也不超 TARGET）
  // 临界：恰好 2× 中位数不算长尾
  assert.equal(splitEligible(240, [240, 120, 120, 120], 3), false);
});

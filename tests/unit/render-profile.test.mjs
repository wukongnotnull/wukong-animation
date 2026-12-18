// 渲染尺寸、帧率与 worker 数的纯函数边界。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import { outputFps, outputSize, proxySampling, renderWorkers } from '../../plugin/engine/core/render-profile.mjs';

test('proxy 帧率最高 15fps，高清保持原帧率', () => {
  assert.equal(outputFps({ fps: 30 }, true), 15);
  assert.equal(outputFps({ fps: 12 }, true), 12);
  assert.equal(outputFps({ fps: 30 }), 30);
});

test('proxy 长边不超过 960 且宽高保持偶数，不放大', () => {
  assert.deepEqual(outputSize({ size: [1920, 1080], fps: 30 }, true), { W: 960, H: 540, fps: 15 });
  assert.deepEqual(outputSize({ size: [1080, 1920], fps: 30 }, true), { W: 540, H: 960, fps: 15 });
  assert.deepEqual(outputSize({ size: [800, 600], fps: 30 }, true), { W: 800, H: 600, fps: 15 });
  assert.deepEqual(outputSize({ size: [1920, 1080], fps: 30 }), { W: 1920, H: 1080, fps: 30 });
});

test('Remotion proxy 只有整除时才按原生时间轴抽帧', () => {
  assert.equal(proxySampling({ fps: 30 }, true, 'remotion'), 2);
  assert.equal(proxySampling({ fps: 25 }, true, 'remotion'), 1);
  assert.equal(proxySampling({ fps: 30 }, true, 'browser'), 1);
  assert.equal(proxySampling({ fps: 30 }, false, 'remotion'), 1);
});

test('renderWorkers 默认保守，环境变量必须是正整数', () => {
  assert.equal(renderWorkers({ proxy: true }, {}), 1);
  assert.equal(renderWorkers({ daily: true }, {}), 1);
  assert.equal(renderWorkers({}, {}), Math.min(2, os.cpus().length));
  assert.equal(renderWorkers({}, { WKA_WORKERS: '3' }), 3);
  for (const value of ['0', '-1', '1.5', 'abc']) assert.throws(() => renderWorkers({}, { WKA_WORKERS: value }), /正整数/);
});

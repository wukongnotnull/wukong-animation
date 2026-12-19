// WebCodecs 原型 Node 侧纯逻辑：env 解析、码率/关键帧计算、chunk 流校验。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  webcodecsEnabled,
  parseBitrateOverride,
  defaultBitrate,
  keyframeInterval,
  codecCandidates,
  encoderConfig,
  createChunkValidator,
} from '../../plugin/engine/pipelines/browser/webcodecs.mjs';

test('webcodecsEnabled 只在 WKA_WEBCODECS=1 时开启', () => {
  assert.equal(webcodecsEnabled({}), false);
  assert.equal(webcodecsEnabled({ WKA_WEBCODECS: '0' }), false);
  assert.equal(webcodecsEnabled({ WKA_WEBCODECS: 'true' }), false);
  assert.equal(webcodecsEnabled({ WKA_WEBCODECS: '1' }), true);
});

test('parseBitrateOverride 缺省为 null，非法值报错', () => {
  assert.equal(parseBitrateOverride({}), null);
  assert.equal(parseBitrateOverride({ WKA_WEBCODECS_BITRATE: '8000000' }), 8000000);
  for (const bad of ['0', '-1', 'abc', '1.5', '']) {
    assert.throws(() => parseBitrateOverride({ WKA_WEBCODECS_BITRATE: bad }), /WKA_WEBCODECS_BITRATE/);
  }
});

test('defaultBitrate 按像素帧率缩放并 clamp', () => {
  // 1080p30 ≈ 8Mbps（0.13 bits/px/frame）
  const hd = defaultBitrate(1920, 1080, 30);
  assert.ok(Math.abs(hd - 1920 * 1080 * 30 * 0.13) < 1, `1080p30 应约 8Mbps，实际 ${hd}`);
  // 540p15 proxy 约 1Mbps
  const proxy = defaultBitrate(960, 540, 15);
  assert.ok(proxy > 500000 && proxy < 2000000, `proxy 应约 1Mbps，实际 ${proxy}`);
  // 极小尺寸地板 500k
  assert.equal(defaultBitrate(2, 2, 1), 500000);
  // 极大尺寸封顶 20M
  assert.equal(defaultBitrate(7680, 4320, 60), 20000000);
  // 结果是整数
  assert.equal(hd, Math.round(hd));
});

test('keyframeInterval 约两秒一个关键帧，至少为 1', () => {
  assert.equal(keyframeInterval(30), 60);
  assert.equal(keyframeInterval(10), 20);
  assert.equal(keyframeInterval(0.4), 1);
});

test('codecCandidates 按 High 优先、Main 兜底', () => {
  assert.deepEqual(codecCandidates(), ['avc1.640034', 'avc1.4d0034']);
});

test('encoderConfig 产出 annexb variable quality 配置', () => {
  const cfg = encoderConfig({ codec: 'avc1.640034', W: 1920, H: 1080, fps: 30, bitrate: 8000000 });
  assert.equal(cfg.codec, 'avc1.640034');
  assert.equal(cfg.width, 1920);
  assert.equal(cfg.height, 1080);
  assert.equal(cfg.framerate, 30);
  assert.equal(cfg.bitrate, 8000000);
  assert.equal(cfg.bitrateMode, 'variable');
  assert.equal(cfg.latencyMode, 'quality');
  assert.equal(cfg.avc.format, 'annexb');
  assert.equal('hardwareAcceleration' in cfg, false, '不设 hardwareAcceleration（no-preference）');
});

test('chunk validator 接受单调递增、首帧 key 的正常流', () => {
  const v = createChunkValidator(3);
  v.accept([{ timestamp: 0, type: 'key' }, { timestamp: 100000, type: 'delta' }]);
  v.accept([{ timestamp: 200000, type: 'delta' }]);
  assert.doesNotThrow(() => v.finish());
});

test('chunk validator 拒绝非单调 timestamp（B 帧重排）', () => {
  const v = createChunkValidator(3);
  v.accept([{ timestamp: 0, type: 'key' }, { timestamp: 200000, type: 'delta' }]);
  assert.throws(() => v.accept([{ timestamp: 100000, type: 'delta' }]), /单调|重排|timestamp/i);
});

test('chunk validator 拒绝相同 timestamp', () => {
  const v = createChunkValidator(2);
  v.accept([{ timestamp: 0, type: 'key' }]);
  assert.throws(() => v.accept([{ timestamp: 0, type: 'delta' }]), /单调|重排|timestamp/i);
});

test('chunk validator 拒绝首 chunk 非 key', () => {
  const v = createChunkValidator(1);
  assert.throws(() => v.accept([{ timestamp: 0, type: 'delta' }]), /key/i);
});

test('chunk validator 拒绝 chunk 总数与帧数不符', () => {
  const few = createChunkValidator(3);
  few.accept([{ timestamp: 0, type: 'key' }]);
  assert.throws(() => few.finish(), /帧数|chunk/);
  const many = createChunkValidator(1);
  many.accept([{ timestamp: 0, type: 'key' }, { timestamp: 100000, type: 'delta' }]);
  assert.throws(() => many.finish(), /帧数|chunk/);
});

test('chunk validator 跨批次保持状态', () => {
  const v = createChunkValidator(2);
  v.accept([]);
  v.accept([{ timestamp: 0, type: 'key' }]);
  v.accept([]);
  v.accept([{ timestamp: 33333, type: 'delta' }]);
  assert.doesNotThrow(() => v.finish());
});

// WebCodecs 帧编码原型：浏览器内 VideoEncoder 直出 annexb H.264，Node 侧裸流 copy mux。
// 设计依据：docs/wukong-code-project/specs/2026-12-18-1720-webcodecs-frame-encoding-prototype-design.md
// opt-in 严格模式：WKA_WEBCODECS=1 开启；不支持/出错直接失败，不静默回退 JPEG。

/** 只认明确的 '1'，其他值一律视为关闭（避免误以为开启却走了 JPEG）。 */
export function webcodecsEnabled(env = process.env) {
  return env.WKA_WEBCODECS === '1';
}

/** WKA_WEBCODECS_BITRATE 覆盖码率（bps）；缺省 null，非法值报错。 */
export function parseBitrateOverride(env = process.env) {
  const raw = env.WKA_WEBCODECS_BITRATE;
  if (raw === undefined) return null;
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0 || String(value) !== raw.trim()) {
    throw new Error(`WKA_WEBCODECS_BITRATE 必须是正整数 bps，实际为 ${JSON.stringify(raw)}`);
  }
  return value;
}

/** 默认码率：0.13 bits/px/frame（1080p30 ≈ 8Mbps），clamp 到 [500k, 20M]。 */
export function defaultBitrate(W, H, fps) {
  const raw = Math.round(W * H * fps * 0.13);
  return Math.min(20_000_000, Math.max(500_000, raw));
}

/** 关键帧间隔：约 2 秒一个，至少每帧都是关键帧的极端情况退为 1。 */
export function keyframeInterval(fps) {
  return Math.max(1, Math.round(2 * fps));
}

/** annexb H.264 候选：探针证实 High/Main 受支持，Baseline(avc1.42001f) 不受支持。 */
export function codecCandidates() {
  return ['avc1.640034', 'avc1.4d0034'];
}

/** VideoEncoder.configure 的配置：探针证实 quantizer 不支持、prefer-hardware headless 不支持，故 variable + 不设 hardwareAcceleration。 */
export function encoderConfig({ codec, W, H, fps, bitrate }) {
  return {
    codec,
    width: W,
    height: H,
    framerate: fps,
    bitrate,
    bitrateMode: 'variable',
    latencyMode: 'quality',
    avc: { format: 'annexb' },
  };
}

/**
 * chunk 流校验：裸 annexb copy mux 无法表达 B 帧重排，要求一帧一 chunk、timestamp 严格单调、首 chunk 为 key。
 * accept(batch) 逐批校验并保持状态；finish() 校验总数。
 */
export function createChunkValidator(expectedFrames) {
  let count = 0;
  let lastTimestamp = -Infinity;
  return {
    accept(batch) {
      for (const chunk of batch) {
        if (!Number.isFinite(chunk.timestamp)) throw new Error(`WebCodecs chunk 缺少有效 timestamp：${JSON.stringify(chunk.timestamp)}`);
        if (count === 0 && chunk.type !== 'key') throw new Error(`WebCodecs 首 chunk 必须是 key frame，实际为 ${chunk.type}`);
        if (chunk.timestamp <= lastTimestamp) {
          throw new Error(`WebCodecs chunk timestamp 非单调递增（${chunk.timestamp} ≤ ${lastTimestamp}）：编码器输出了 B 帧重排，裸流 mux 无法表达`);
        }
        lastTimestamp = chunk.timestamp;
        count += 1;
      }
    },
    finish() {
      if (count !== expectedFrames) throw new Error(`WebCodecs chunk 总数 ${count} 与帧数 ${expectedFrames} 不符：编码器丢帧或融合了帧`);
    },
  };
}

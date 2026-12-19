// WebCodecs 帧编码原型：浏览器内 VideoEncoder 直出 annexb H.264，Node 侧裸流 copy mux。
// 设计依据：docs/wukong-code-project/specs/2026-12-18-1720-webcodecs-frame-encoding-prototype-design.md
// opt-in 严格模式：WKA_WEBCODECS=1 开启；不支持/出错直接失败，不静默回退 JPEG。

/** 只认明确的 '1'，其他值一律视为关闭（避免误以为开启却走了 JPEG）。 */
export function webcodecsEnabled(env = process.env) {
  return env.WKA_WEBCODECS === '1';
}

/**
 * 生产接入的启用语义解析（issue #200）：四态 env × proxy 分流。
 * auto（未设置）只在 proxy=true 启用——preview --native（daily+非 proxy）是质量验收用途，留 JPEG；
 * =0 全关；=1 全开 lenient（失败回退 JPEG）；=strict 全开严格（失败即报错，CI/排障用）。
 * 非 browser 管线一律不启用。返回 cacheDomain 供 keyOf 分域——按解析结果而非运行时探针，
 * 因为缓存查找发生在浏览器探针之前，且两路径产物都是合法 mp4（spec 论证）。
 */
export function resolveWebCodecsMode(env = process.env, { proxy = false, pipelineName = 'browser' } = {}) {
  const off = { enabled: false, strict: false, cacheDomain: '' };
  if (pipelineName !== 'browser') return off;
  const raw = env.WKA_WEBCODECS;
  if (raw !== undefined && !['0', '1', 'strict'].includes(raw)) {
    throw new Error(`WKA_WEBCODECS 只能是 0（关闭）、1（强制开启）或 strict（严格模式），实际为 ${JSON.stringify(raw)}`);
  }
  const enabled = raw === '1' || raw === 'strict' || (raw === undefined && proxy);
  if (!enabled) return off;
  const strict = raw === 'strict';
  const bitrate = env.WKA_WEBCODECS_BITRATE;
  return { enabled, strict, cacheDomain: `-wc${bitrate ? `-${bitrate}` : ''}` };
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

// ———— 页面侧函数：经 page.evaluate 序列化注入，必须自包含（不能引用模块作用域）————

/**
 * codec 支持探针：对 Node 侧构造好的候选配置逐个 isConfigSupported，返回首个支持的 codec 或 null。
 * 配置由 Node 侧 encoderConfig 构造后传入，保证探针与实际编码配置是同一份。
 * 生产接入（issue #200）在 renderShots 启动浏览器后探一次，决定整次渲染走哪条路。
 */
export async function probeCodecSupportPage(configs) {
  if (typeof VideoEncoder === 'undefined') return null;
  for (const cfg of configs) {
    try {
      const support = await VideoEncoder.isConfigSupported(cfg);
      if (support.supported) return { codec: cfg.codec };
    } catch {
      // 配置非法/不识别的 codec 视为不支持，试下一个候选
    }
  }
  return null;
}


/**
 * 初始化：探测 codec、创建编码器。返回实际配置；不支持则抛错（严格模式）。
 * 状态挂在 window.__wkWc：{ encoder, chunks, error }。
 */
export async function wcInitPage(args) {
  if (typeof VideoEncoder === 'undefined') {
    throw new Error('此浏览器环境没有 VideoEncoder（WebCodecs 不可用）。去掉 WKA_WEBCODECS 即回 JPEG 路径');
  }
  const attempts = [];
  let config = null;
  for (const codec of args.codecs) {
    const candidate = {
      codec,
      width: args.width,
      height: args.height,
      framerate: args.fps,
      bitrate: args.bitrate,
      bitrateMode: 'variable',
      latencyMode: 'quality',
      avc: { format: 'annexb' },
    };
    let support;
    try {
      support = await VideoEncoder.isConfigSupported(candidate);
    } catch (e) {
      support = { supported: false, error: String(e && e.message || e) };
    }
    attempts.push(`${codec}: ${support.supported ? '支持' : `不支持${support.error ? `（${support.error}）` : ''}`}`);
    if (!config && support.supported) config = candidate;
  }
  if (!config) {
    throw new Error(`WebCodecs H.264 annexb 不可用：${attempts.join('；')}。去掉 WKA_WEBCODECS 即回 JPEG 路径`);
  }
  const state = { chunks: [], error: null, encoder: null };
  state.encoder = new VideoEncoder({
    output: (chunk) => {
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      state.chunks.push({ timestamp: chunk.timestamp, type: chunk.type, data });
    },
    error: (e) => { state.error = String(e && e.message || e); },
  });
  state.encoder.configure(config);
  window.__wkWc = state;
  return { codec: config.codec, bitrate: config.bitrate, attempts };
}

/** 单帧：绘制 → VideoFrame → encode → close → 背压 → drain。返回本批 chunks 与分段耗时。 */
export async function wcFramePage(args) {
  const st = window.__wkWc;
  if (!st || !st.encoder) throw new Error('WebCodecs 编码器未初始化');
  if (st.error) throw new Error(`WebCodecs 编码器此前报错：${st.error}`);
  const renderStart = performance.now();
  wk._renderAt(args.id, args.meta, args.t, args.frame);
  const videoFrameStart = performance.now();
  const frame = new VideoFrame(wk.canvas, { timestamp: args.timestamp, duration: args.duration });
  const encodeStart = performance.now();
  st.encoder.encode(frame, { keyFrame: args.keyFrame });
  frame.close();
  const waitStart = performance.now();
  const deadline = waitStart + 5000;
  while (st.encoder.encodeQueueSize > args.maxQueue) {
    if (st.error) throw new Error(`WebCodecs 编码器报错：${st.error}`);
    if (performance.now() > deadline) throw new Error(`WebCodecs 编码队列 5 秒未排空（queueSize=${st.encoder.encodeQueueSize}），疑似死锁`);
    await new Promise((resolve) => setTimeout(resolve, 4));
  }
  const drainStart = performance.now();
  const chunks = st.chunks;
  st.chunks = [];
  const done = performance.now();
  return {
    chunks,
    renderMs: videoFrameStart - renderStart,
    videoFrameMs: encodeStart - videoFrameStart,
    encodeSubmitMs: waitStart - encodeStart,
    encodeWaitMs: drainStart - waitStart,
    drainMs: done - drainStart,
  };
}

/** 收尾：flush 取回尾部 chunks，校验编码器无错后关闭。 */
export async function wcFinishPage() {
  const st = window.__wkWc;
  if (!st || !st.encoder) throw new Error('WebCodecs 编码器未初始化');
  const flushStart = performance.now();
  try {
    await st.encoder.flush();
  } catch (e) {
    throw new Error(`WebCodecs flush 失败：${st.error || (e && e.message) || e}`);
  }
  if (st.error) throw new Error(`WebCodecs 编码器报错：${st.error}`);
  const chunks = st.chunks;
  st.chunks = [];
  try { st.encoder.close(); } catch { /* 已关闭也算收尾成功 */ }
  window.__wkWc = null;
  return { chunks, flushMs: performance.now() - flushStart };
}

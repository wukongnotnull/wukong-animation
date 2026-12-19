import os from 'node:os';

export const outputFps = (film, proxy = false) => proxy ? Math.min(15, film.fps) : film.fps;

/** Remotion 小样：原生帧率能被小样帧率整除时，按原生时间轴每 N 帧抽一帧；否则为 1（按输出帧率绘制）。 */
export function proxySampling(film, proxy, pipelineName) {
  const out = outputFps(film, proxy);
  return proxy && pipelineName === 'remotion' && out < film.fps && film.fps % out === 0 ? film.fps / out : 1;
}

/** 小样长边不超过960，不放大；偶数像素供H.264编码。 */
export function outputSize(film, proxy = false) {
  const [W, H] = film.size;
  const scale = proxy ? Math.min(1, 960 / Math.max(W, H)) : 1;
  return { W: Math.max(2, Math.round(W * scale / 2) * 2), H: Math.max(2, Math.round(H * scale / 2) * 2), fps: outputFps(film, proxy) };
}

export function renderWorkers(job, env = process.env) {
  if (env.WKA_WORKERS !== undefined) {
    const count = Number(env.WKA_WORKERS);
    if (!Number.isInteger(count) || count < 1) throw new Error('WKA_WORKERS 必须是正整数');
    return count;
  }
  // proxy/daily 自适应并行（issue #203）：光栅在页面主线程串行，workers=1 是 JPEG
  // 时代内存遗产（WebCodecs 峰值内存已降至 1/6）。梯子实测 w2 缩放效率 67-90%、w3 仍有
  // 收益、w4 超出常见镜数且噪声主导——按核数一半、封顶 3。解码像素跨 workers 逐比特一致。
  if (job.proxy || job.daily) return Math.min(3, Math.max(1, Math.floor(os.cpus().length / 2)));
  return Math.min(2, os.cpus().length);
}

// 电子音小工具：在 synth 的缓冲上直接写波形（方波 / 三角 / 正弦，带滑音与颤音），配乐和音效共用。
const TAU = Math.PI * 2;
const wave = { sine: (p) => Math.sin(p), square: (p) => Math.tanh(4 * Math.sin(p)) * 0.6, tri: (p) => (2 / Math.PI) * Math.asin(Math.sin(p)) };

/** 一个电子音：f0→f1 指数滑音，vib 为颤音深度（半音）、vrate 颤音速度（Hz）。 */
export function tone(buf, { at, f0, f1 = f0, dur = 0.2, gain = 0.2, type = 'square', vib = 0, vrate = 6, pan = 0, attack = 0.005, release = 0.05 }) {
  const sr = buf.sr, s0 = Math.floor(at * sr), n = Math.floor(dur * sr), w = wave[type];
  let ph = 0;
  for (let i = 0; i < n && s0 + i < buf.L.length; i++) {
    const t = i / sr, q = t / dur;
    const f = f0 * Math.pow(f1 / f0, q) * Math.pow(2, (vib * Math.sin(TAU * vrate * t)) / 12);
    ph += (TAU * f) / sr;
    const env = Math.min(1, t / attack) * Math.min(1, (dur - t) / release);
    const v = w(ph) * env * gain;
    buf.L[s0 + i] += v * (1 - Math.max(0, pan));
    buf.R[s0 + i] += v * (1 + Math.min(0, pan));
  }
}

/** 一小段噪声（喷气 / 嘶）：lp 为一阶低通系数 0..1，越小越闷。 */
export function hiss(buf, { at, dur = 0.5, gain = 0.2, lp = 0.3, seed = 1, rng }) {
  const sr = buf.sr, s0 = Math.floor(at * sr), n = Math.floor(dur * sr), r = rng(seed);
  let y = 0;
  for (let i = 0; i < n && s0 + i < buf.L.length; i++) {
    const t = i / sr;
    y += lp * (r() * 2 - 1 - y);
    const env = Math.min(1, t / 0.01) * Math.exp(-t * 3 / dur);
    buf.L[s0 + i] += y * env * gain;
    buf.R[s0 + i] += y * env * gain;
  }
}

// 配乐：低频脉冲（像心跳的正弦下滑）、一层很轻的低音长音，加稀疏的电子提示音。A 小调，84 BPM。
const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
/** 低频脉冲：频率从 f0 下滑到 f1 的正弦，快速衰减。 */
function pulse(buf, { at, f0 = 90, f1 = 46, gain = 0.3, len = 0.5 }) {
  const sr = buf.sr, s0 = Math.floor(at * sr);
  let ph = 0;
  for (let i = 0; i < len * sr && s0 + i < buf.L.length; i++) {
    const t = i / sr;
    ph += (2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-t * 18))) / sr;
    const v = Math.sin(ph) * Math.exp(-t * 7) * Math.min(1, t / 0.004) * gain;
    buf.L[s0 + i] += v; buf.R[s0 + i] += v;
  }
}
/** 电子提示音：短促的正弦加一点三次谐波，左右可偏。 */
function blip(buf, { at, f, gain = 0.06, len = 0.18, pan = 0 }) {
  const sr = buf.sr, s0 = Math.floor(at * sr);
  for (let i = 0; i < len * sr && s0 + i < buf.L.length; i++) {
    const t = i / sr, v = (Math.sin(2 * Math.PI * f * t) + 0.2 * Math.sin(6 * Math.PI * f * t)) * Math.exp(-t * 22) * Math.min(1, t / 0.002) * gain;
    buf.L[s0 + i] += v * (1 - pan) * 0.7; buf.R[s0 + i] += v * (1 + pan) * 0.7;
  }
}
/** 低音长音：两路略微失谐的正弦，缓起缓收。 */
function drone(buf, { from, to, f, gain }) {
  const sr = buf.sr;
  for (let i = Math.floor(from * sr); i < Math.min(buf.L.length, to * sr); i++) {
    const t = i / sr, env = seg(t, from, from + 2) * (1 - seg(t, to - 2, to));
    const v = (Math.sin(2 * Math.PI * f * t) + 0.6 * Math.sin(2 * Math.PI * (f * 1.004) * t) + 0.25 * Math.sin(4 * Math.PI * f * t)) * env * gain;
    buf.L[i] += v; buf.R[i] += v;
  }
}
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 84, meter: [4, 4], offset: 0.3, sections: [{ name: '雨', start: 0.3, end: 4 }, { name: '列首', start: 4, end: 7.5 }, { name: '钥匙', start: 7.5, end: 11.5 }, { name: '片名', start: 11.5, end: duration }], hits: [{ name: '钥匙', at: 8.0 }, { name: '片名', at: 12.4 }] };
  const { beats } = synth.grid({ ...grid, duration });
  drone(bgm, { from: 0, to: duration, f: 55, gain: 0.05 });
  beats.forEach((at, i) => {
    if (at > duration - 1.6) return;
    pulse(bgm, { at, gain: i % 4 === 0 ? 0.32 : 0.16 });
  });
  // 稀疏的提示音：A 小调五声里的高音，前段疏、钥匙段一串上行、片名处一组和音
  [[1.2, 'E6'], [2.9, 'A5'], [4.6, 'C6'], [5.5, 'D6'], [6.4, 'E6']].forEach(([at, n], k) => blip(bgm, { at, f: synth.freq(n), pan: k % 2 ? 0.4 : -0.4 }));
  ['A5', 'C6', 'D6', 'E6', 'G6', 'A6'].forEach((n, k) => blip(bgm, { at: 8.0 + k * 0.36, f: synth.freq(n), gain: 0.05, pan: -0.5 + k * 0.2 }));
  ['A4', 'E5', 'A5', 'C6'].forEach((n, k) => synth.qin(bgm, { at: 12.4 + k * 0.05, note: n, dur: 2.6, gain: 0.07, bright: 0.9, vibrato: 0 }));
  synth.reverb(bgm, { mix: 0.3, size: 0.85 });
  synth.writeWav(bgm, out);
  return { grid };
}

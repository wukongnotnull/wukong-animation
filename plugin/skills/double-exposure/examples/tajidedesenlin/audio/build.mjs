// 环境声与音效：林间的风（前半）渐变成夜里的海浪（后半）；鸟飞过时两声短鸣。
// 鸟鸣用扫频的正弦直接合成（synth 没有现成音色）。
function chirp(buf, { at, f0, f1, dur = 0.12, gain = 0.06, pan = 0 }) {
  const sr = buf.sr, i0 = Math.floor(at * sr), n = Math.floor(dur * sr);
  let ph = 0;
  for (let k = 0; k < n && i0 + k < buf.L.length; k++) {
    const q = k / n, f = f0 + (f1 - f0) * q, env = Math.sin(Math.PI * q) ** 2;
    ph += (2 * Math.PI * f) / sr;
    const v = Math.sin(ph) * env * gain;
    buf.L[i0 + k] += v * (1 - pan * 0.5);
    buf.R[i0 + k] += v * (1 + pan * 0.5);
  }
}
export default async function ({ synth, duration, outDir }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: 12.5, gain: 0.05, drops: 0, fade: 2, seed: 21 });
  synth.water(amb, { from: 11, to: duration, gain: 0.11, drops: 0, fade: 2.5, seed: 22 });
  synth.reverb(amb, { mix: 0.3, size: 0.9 });
  const fx = synth.buffer(duration);
  for (const [at, pan] of [[8.2, -0.4], [8.38, -0.3], [9.3, 0.3], [9.46, 0.4]]) chirp(fx, { at, f0: 3200, f1: 4400, dur: 0.11, gain: 0.05, pan });
  synth.reverb(fx, { mix: 0.35, size: 0.8 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

// 环境声与音效：远处的街声铺底；钢笔在纸上的沙沙声（线稿 0.3–3.2s）；刷色时的轻刷声；落款时笔尖几下。
// 钢笔沙沙与刷色声用带种子的噪声直接合成（synth 没有现成音色）。
function noiseBurst(buf, synth, { at, dur, gain, tone = 0.35, seed = 1 }) {
  const r = synth.rng(seed), sr = buf.sr, n = Math.floor(dur * sr), i0 = Math.floor(at * sr);
  let lp = 0;
  for (let k = 0; k < n && i0 + k < buf.L.length; k++) {
    const e = Math.sin((Math.PI * k) / n) ** 2;
    lp += tone * ((r() * 2 - 1) - lp);
    const v = lp * e * gain;
    buf.L[i0 + k] += v;
    buf.R[i0 + k] += v * 0.9;
  }
}
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.05, drops: 0, seed: 11 });
  const fx = synth.buffer(duration);
  const r0 = synth.rng(93), r = Object.assign(r0, { range: (a, b) => a + (b - a) * r0() });
  for (let t = 0.3; t < 3.2; t += r.range(0.07, 0.16)) noiseBurst(fx, synth, { at: t, dur: r.range(0.05, 0.12), gain: 0.07, tone: 0.6, seed: Math.round(t * 1000) });
  for (const t of [4.1, 4.6, 5.2, 6.3, 6.7, 10.8, 11.6, 12.3]) noiseBurst(fx, synth, { at: t, dur: 0.5, gain: 0.05, tone: 0.08, seed: Math.round(t * 100) });
  for (let t = cues['落款'][0]; t < cues['落款'][1]; t += 0.14) noiseBurst(fx, synth, { at: t, dur: 0.08, gain: 0.06, tone: 0.6, seed: Math.round(t * 1000) + 7 });
  synth.reverb(fx, { mix: 0.15, size: 0.4 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

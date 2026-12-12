// 音效：城市点弹出的「啵」，飞机出发的「呼」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration), r = synth.rng(67), sr = fx.sr;
  [0.85, 1.15, 1.45].forEach((at, i) => synth.qin(fx, { at, note: ['E6', 'G6', 'B6'][i], dur: 0.25, gain: 0.06, bright: 1, slide: 3, vibrato: 0 }));
  let lp = 0;
  for (let i = Math.floor(4.4 * sr); i < Math.floor(5.6 * sr); i++) { const k = (i / sr - 4.4) / 1.2, e = Math.sin(k * Math.PI); lp += ((r() * 2 - 1) - lp) * (0.05 + 0.2 * k); fx.L[i] += lp * 0.15 * e; fx.R[i] += lp * 0.15 * e; }
  synth.reverb(fx, { mix: 0.2 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

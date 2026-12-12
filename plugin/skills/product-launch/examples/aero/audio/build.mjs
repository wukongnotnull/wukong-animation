// 音效：大字与名字砸入的低频「砰」、光扫过的「唰」、指示灯的「滴」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration), sr = fx.sr, r = synth.rng(66);
  const boom = (at, g) => { const a = Math.floor(at * sr); for (let i = 0; i < sr * 0.6; i++) { const t = i / sr, v = Math.sin(2 * Math.PI * (40 + 60 * Math.exp(-t * 12)) * t) * Math.exp(-t * 5) * g; fx.L[a + i] += v; fx.R[a + i] += v; } };
  [0.2, 1.2, 2.2].forEach((at) => boom(at, 0.25)); boom(12.2, 0.35);
  let lp = 0; for (let i = Math.floor(5.5 * sr); i < Math.floor(6.7 * sr); i++) { const k = (i / sr - 5.5) / 1.2, e = Math.sin(k * Math.PI); lp += ((r() * 2 - 1) - lp) * (0.1 + 0.4 * k); fx.L[i] += lp * 0.08 * e; fx.R[i] += lp * 0.08 * e; }
  synth.qin(fx, { at: 8.4, note: 'E7', dur: 0.4, gain: 0.05, bright: 1, vibrato: 0 });
  synth.reverb(fx, { mix: 0.2 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

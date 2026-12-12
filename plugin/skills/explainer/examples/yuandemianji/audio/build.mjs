// 音效：画圆的「沙」、扇形落位的轻「嗒」、结论框住的「叮」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration), r = synth.rng(66), sr = fx.sr;
  const a = Math.floor(0.2 * sr), n = Math.floor(1.4 * sr); let prev = 0;
  for (let i = 0; i < n; i++) { const x = r() * 2 - 1, hp = x - prev; prev = x; const e = Math.sin((i / n) * Math.PI) * (0.6 + 0.4 * Math.sin(i / sr * 30)); fx.L[a + i] += hp * 0.035 * e; fx.R[a + i] += hp * 0.035 * e; }
  for (let i = 0; i < 12; i++) synth.knock(fx, { at: 4.4 + 0.75 + (i / 12) * 2.2, gain: 0.06, seed: i + 1, pan: (i / 11 - 0.5) * 0.6 });
  synth.qin(fx, { at: 13.1, note: 'C7', dur: 1.2, gain: 0.06, bright: 1 });
  synth.reverb(fx, { mix: 0.2 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

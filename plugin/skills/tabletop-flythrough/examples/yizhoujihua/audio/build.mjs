// 音效：卡片抬起的「唰」、放回的「嗒」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration), r = synth.rng(112), sr = fx.sr;
  const swish = (at) => { const a = Math.floor(at * sr), n = Math.floor(0.35 * sr); let prev = 0; for (let i = 0; i < n; i++) { const x = r() * 2 - 1, hp = x - prev; prev = x; const e = Math.sin((i / n) * Math.PI) ** 2; fx.L[a + i] += hp * 0.05 * e; fx.R[a + i] += hp * 0.05 * e; } };
  [3.9, 6.3, 8.8, 11.8].forEach(swish);
  [6.4, 8.8, 11.2].forEach((at, i) => synth.knock(fx, { at, gain: 0.12, seed: i + 1 }));
  synth.reverb(fx, { mix: 0.15 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

// 音效：书板翻开的「哗」，纸片立起的轻「啪」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration), r = synth.rng(119);
  const a = Math.floor(0.8 * fx.sr), n = Math.floor(2.6 * fx.sr);
  let prev = 0, lp = 0;
  for (let i = 0; i < n; i++) { const x = r() * 2 - 1, hp = x - prev; prev = x; lp += (hp - lp) * 0.3; const env = Math.sin((i / n) * Math.PI) ** 2; fx.L[a + i] += lp * 0.06 * env; fx.R[a + i] += lp * 0.05 * env; }
  [4.4, 4.55, 4.6, 4.7, 4.75, 4.85, 4.9, 5.0, 8.2, 12.2].forEach((at, i) => synth.knock(fx, { at: at + 0.35, gain: 0.1, seed: i + 1, pan: ((i % 3) - 1) * 0.4 }));
  synth.reverb(fx, { mix: 0.2 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

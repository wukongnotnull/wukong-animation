// 音效：翻牌的嗒嗒声。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  const [a, b] = cues['翻牌'];
  for (let t = a; t < b; t += 0.07) synth.knock(fx, { at: t, gain: 0.05, seed: Math.round(t * 100) });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

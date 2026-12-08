// 音效：秒针每秒一声轻的嗒（指针刻出之后）；机芯入画后擒纵轮每秒三下更轻的嗒。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration);
  for (let t = 7; t < duration - 0.5; t += 1) synth.knock(fx, { at: t, gain: 0.1, seed: t });
  for (let t = 9.5; t < 14.5; t += 1 / 3) synth.knock(fx, { at: t, gain: 0.035, seed: Math.round(t * 30) });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

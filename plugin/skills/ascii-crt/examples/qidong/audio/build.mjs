// 音效：键盘与磁盘的嗒嗒声（打字与载入时）。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration);
  for (let t = 0.2; t < 3.4; t += 0.06) synth.knock(fx, { at: t, gain: 0.05, seed: Math.round(t * 100) });
  for (let t = 8.0; t < 11.0; t += 0.12) synth.knock(fx, { at: t, gain: 0.06, seed: Math.round(t * 100) + 1 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

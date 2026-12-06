// 音效：每个徽章弹出一声轻嗒，货车到店一声。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  for (const at of [11.8, 12.4, 13.0, 13.6]) synth.knock(fx, { at, gain: 0.15, seed: Math.round(at * 10) });
  synth.knock(fx, { at: cues['到店'][0], gain: 0.28 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

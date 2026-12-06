// 音效：画完一样东西时一声轻快的"嗒"。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  for (const at of [1.4, 2.9, 5.5, 6.9, 10.0, 11.4, 12.8]) synth.knock(fx, { at, gain: 0.16, seed: Math.round(at * 10) });
  synth.knock(fx, { at: cues['标题'][1], gain: 0.25 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

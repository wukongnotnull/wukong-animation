// 音效：插入一声"咔"、拧紧几声轻响、完成一声。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: 6.3, gain: 0.3 });
  for (const at of [8.6, 8.9, 9.2, 9.5]) synth.knock(fx, { at, gain: 0.12, seed: Math.round(at * 10) });
  synth.knock(fx, { at: cues['完成'][0], gain: 0.25 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

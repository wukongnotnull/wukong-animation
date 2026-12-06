// 音效：剪刀"咔嚓"（剪开、剪鳞）、红纸掠过的轻响、福字落定的一声笃。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  for (const at of [4.8, 5.3, 5.8, 6.3, 6.4, 6.6, 6.8, 7.0]) synth.knock(fx, { at, gain: 0.14, seed: Math.round(at * 10) });
  synth.knock(fx, { at: cues['福'][1], gain: 0.5 });
  synth.reverb(fx, { mix: 0.15 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

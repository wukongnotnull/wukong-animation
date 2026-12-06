// 音效：大字冲出一声重击。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: cues['冲出'][0], gain: 0.5 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

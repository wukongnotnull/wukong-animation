// 音效：两次划掉各一声脆响，「开始」落定一记重击。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: cues['划掉一'][0], gain: 0.3, seed: 5, pan: 0.4 });
  synth.knock(fx, { at: cues['划掉二'][0], gain: 0.3, seed: 6, pan: 0.4 });
  synth.knock(fx, { at: cues['开始'][0], gain: 0.6, seed: 7 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

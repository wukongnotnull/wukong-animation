// 音效：接住与按下的成功音、导火索的嘶嘶。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  synth.water(fx, { from: 3.6, to: 7.2, gain: 0.03 });
  synth.water(fx, { from: 8.1, to: 11.1, gain: 0.03 });
  for (const c of ['接住', '按下']) ['C6', 'E6', 'G6'].forEach((n, k) => synth.qin(fx, { at: cues[c][0] + k * 0.06, note: n, dur: 0.2, gain: 0.12, bright: 1 }));
  synth.knock(fx, { at: cues['按下'][0], gain: 0.4 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

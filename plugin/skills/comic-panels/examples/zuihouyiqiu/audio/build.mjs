// 音效：每一格砸进来的一声闷响、出手的"嗖"、入网的"唰"。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  for (const id of ['格一', '格二', '格三', '格四']) synth.knock(fx, { at: cues[id][0], gain: 0.3, seed: Math.round(cues[id][0] * 10) });
  ['A5', 'C6', 'E6', 'A6'].forEach((n, k) => synth.qin(fx, { at: cues['出手'][0] + k * 0.04, note: n, dur: 0.12, gain: 0.06, bright: 1 }));
  synth.water(fx, { from: cues['入网'][0], to: cues['入网'][0] + 0.35, gain: 0.22 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

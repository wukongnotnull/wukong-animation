// 音效：射击的短促高音、命中爆炸。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  for (let k = 0; k < 8; k++) synth.qin(fx, { at: 3.5 + 0.4 + k * 0.5, note: 'E6', dur: 0.06, gain: 0.06, bright: 1 });
  synth.qin(fx, { at: cues['命中'][0] - 0.6, note: 'E6', dur: 0.06, gain: 0.06, bright: 1 });
  synth.knock(fx, { at: cues['命中'][0], gain: 0.5 });
  synth.water(fx, { from: cues['命中'][0], to: cues['命中'][0] + 0.6, gain: 0.12 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

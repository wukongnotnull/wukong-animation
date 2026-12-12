// 音效：底座落下「咚」，物件弹出「啵」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration);
  const pop = (at, note, gain = 0.07) => synth.qin(fx, { at, note, dur: 0.25, gain, bright: 1, vibrato: 0, slide: 3 });
  synth.knock(fx, { at: 0.9, gain: 0.5 });
  pop(2.8, 'G5');
  [3.7, 4.1, 4.5, 4.9, 5.3].forEach((at, i) => pop(at + 0.05, ['C6', 'D6', 'E6', 'G6', 'A6'][i]));
  [5.6, 5.8, 6.0, 6.2, 6.4, 6.6, 6.8].forEach((at, i) => pop(at + 0.05, ['E6', 'G6', 'A6', 'C7', 'A6', 'G6', 'E6'][i], 0.04));
  pop(12.8, 'C6', 0.08);
  synth.reverb(fx, { mix: 0.15 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

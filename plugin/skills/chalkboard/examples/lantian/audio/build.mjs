// 音效：粉笔落板的轻"嗒"（写字、点分子、画圈），稀疏地点在动作开始处。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  const taps = [0.2, 0.6, 1.0, 1.4, 2.1, 2.7, 4.2, 4.5, 4.8, 5.1, 5.4, 6.3, 8.1, 8.8, 9.5];
  taps.forEach((at, i) => synth.knock(fx, { at, gain: 0.1, seed: i + 3 }));
  synth.knock(fx, { at: cues['结论'][1], gain: 0.22 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

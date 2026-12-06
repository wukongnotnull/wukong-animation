// 音效：每一块起笔时勾线笔点在纸上的轻"嗒"；结论写出时稍重的一声；收尾三个对勾各一声。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  const taps = [0.1, 0.6, 1.3, 1.7, 2.45, 3.0, 3.35, 4.7, 5.1, 5.35, 6.8, 7.4, 7.7, 8.5, 10.5, 11.0, 11.25];
  taps.forEach((at, i) => synth.knock(fx, { at, gain: 0.07, seed: i + 11, pan: (i % 3) * 0.25 - 0.25 }));
  synth.knock(fx, { at: cues['结论'][0], gain: 0.16 });
  [14.1, 14.35, 14.6].forEach((at, i) => synth.knock(fx, { at, gain: 0.09, seed: 40 + i, pan: i * 0.4 - 0.4 }));
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

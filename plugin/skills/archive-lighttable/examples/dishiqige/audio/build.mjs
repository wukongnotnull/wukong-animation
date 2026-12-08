// 音效：胶片条落到灯箱上的轻响、放大镜停住一声、油性笔画圈的两下、相纸被拿起。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  [1.4, 1.85, 2.3].forEach((at, i) => synth.knock(fx, { at, gain: 0.08, seed: 30 + i, pan: i - 1 }));
  synth.knock(fx, { at: 7.0, gain: 0.12, seed: 4 });
  for (const at of [12.7, 13.4, 13.8]) synth.knock(fx, { at, gain: 0.04, seed: 8 });
  synth.knock(fx, { at: cues['拿起'][0], gain: 0.1, seed: 12 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

// 环境声：放映机的沙沙声（压低的流水声，无水滴）与傍晚远处的车流底噪。
export default async function ({ synth, duration, outDir }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.025, drops: 0, seed: 5 });
  synth.water(amb, { from: 11, to: duration, gain: 0.03, drops: 0, fade: 1.5, seed: 8 });
  return [{ file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 }];
}

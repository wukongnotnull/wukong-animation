// 环境声：几乎听不见的房间底噪（压低的流水声）。
export default async function ({ synth, duration, outDir }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.02 });
  return [{ file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 }];
}

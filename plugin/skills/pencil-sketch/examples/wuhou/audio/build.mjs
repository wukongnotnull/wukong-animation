// 环境声：极轻的室内底噪（压低的流水声）；音效：无，速写的安静就是声音。
export default async function ({ synth, duration, outDir }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.025 });
  return [{ file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 }];
}

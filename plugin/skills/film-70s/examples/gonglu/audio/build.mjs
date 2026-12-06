// 环境声：荒原的风（压低的流水声）。
export default async function ({ synth, duration, outDir }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.06 });
  synth.reverb(amb, { mix: 0.4 });
  return [{ file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 }];
}

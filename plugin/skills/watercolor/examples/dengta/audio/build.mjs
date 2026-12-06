// 环境声：海浪（流水声）全程铺底。
export default async function ({ synth, duration, outDir }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.12 });
  synth.reverb(amb, { mix: 0.3 });
  return [{ file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 }];
}

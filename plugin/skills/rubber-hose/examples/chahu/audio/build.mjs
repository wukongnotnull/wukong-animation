// 环境声：放映机沙沙；音效：壶盖"啵"一声。
export default async function ({ synth, duration, outDir }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.035 });
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: 5.0, gain: 0.3 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

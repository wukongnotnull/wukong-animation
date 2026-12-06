// 环境声：放映机沙沙；音效：报纸停住一声"啪"。
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.04 });
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: cues['头条'][0], gain: 0.4 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

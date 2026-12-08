// 环境声：极轻的屋内底噪（低通噪声，没有水滴）；音效：s02 一声收音机旋钮的轻响。
export default async function ({ synth, duration, outDir }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.04, fade: 2, drops: 0, seed: 13 });
  synth.knock(amb, { at: 5.2, gain: 0.05, seed: 6, pan: -0.4 });
  return [{ file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 }];
}

// 环境声：机器运转的低噪（压低的流水声）从开机起；音效：开机一声。
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: cues['开机'][0], to: duration, gain: 0.05 });
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: cues['开机'][0], gain: 0.35 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

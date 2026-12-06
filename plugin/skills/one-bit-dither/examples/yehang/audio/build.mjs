// 环境声：海浪；音效：灯塔亮起一声。
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.1 });
  const fx = synth.buffer(duration);
  synth.qin(fx, { at: cues['亮灯'][0], note: 'E6', dur: 1.5, gain: 0.08, bright: 1 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

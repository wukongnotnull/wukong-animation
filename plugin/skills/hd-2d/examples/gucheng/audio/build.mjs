// 环境声：黄昏的风；音效：点灯一声轻叮。
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.05 });
  const fx = synth.buffer(duration);
  synth.qin(fx, { at: cues['点灯'][0], note: 'C6', dur: 1.2, gain: 0.08, bright: 1 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

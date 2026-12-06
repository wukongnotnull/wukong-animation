// 环境声：山坡上的风；音效：掷出一声。
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.06 });
  const fx = synth.buffer(duration);
  synth.qin(fx, { at: cues['掷出'][0], note: 'E6', dur: 0.3, gain: 0.08, bright: 1 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

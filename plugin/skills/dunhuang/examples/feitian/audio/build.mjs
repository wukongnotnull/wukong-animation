// 环境声：洞窟里极轻的风；音效：榜题显现时一声轻叩。
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.04 });
  synth.reverb(amb, { mix: 0.5, size: 0.9 });
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: cues['榜题'][0], gain: 0.3 });
  synth.reverb(fx, { mix: 0.4 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

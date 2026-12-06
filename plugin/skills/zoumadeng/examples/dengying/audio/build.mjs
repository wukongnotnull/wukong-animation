// 环境声：极轻的夜风（流水声压低当作风声）；音效：点灯一声轻叩。
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.05 });
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: cues['点灯'][0], gain: 0.3 });
  synth.reverb(fx, { mix: 0.25 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

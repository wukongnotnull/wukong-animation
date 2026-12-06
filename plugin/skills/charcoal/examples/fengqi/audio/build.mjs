// 环境声：风（压低、加大混响的流水声）；音效：题字落定时一声闷叩。
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.07 });
  synth.reverb(amb, { mix: 0.5, size: 0.9 });
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: cues['题字'][1], gain: 0.35 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

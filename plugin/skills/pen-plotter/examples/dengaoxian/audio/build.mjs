// 环境声：绘图仪电机的轻沙沙（压低的流水声）；音效：换笔一声咔。
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0.1, to: duration - 2, gain: 0.04 });
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: cues['换笔'][0], gain: 0.3 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

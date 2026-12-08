// 环境声：冬夜的风；音效：踩雪的脚步、切换模式的"嘀"。
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.04 });
  const fx = synth.buffer(duration);
  for (let t = 6.8; t < 13.2; t += 0.42) synth.knock(fx, { at: t, gain: 0.06, seed: Math.round(t * 10) });
  synth.qin(fx, { at: cues['切换'][0], note: 'A6', dur: 0.12, gain: 0.08, bright: 1 });
  synth.qin(fx, { at: cues['切换'][0] + 0.12, note: 'E7', dur: 0.12, gain: 0.08, bright: 1 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

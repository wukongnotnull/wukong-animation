// 环境声：很轻的流水底噪（像窗外的浇水声）；音效：写标注与图注时铅笔点在纸上的轻"嗒"。
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.03, drops: 0.3 });
  const fx = synth.buffer(duration);
  const taps = [2.0, 2.3, 2.5, 6.3, 9.1, 12.8, 13.0];
  taps.forEach((at, i) => synth.knock(fx, { at, gain: 0.06, seed: i + 5, pan: i % 2 ? 0.2 : -0.2 }));
  synth.knock(fx, { at: cues['题目'][0], gain: 0.1 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

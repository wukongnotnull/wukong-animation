// 音效：每次数字翻牌一声重笃加格子滑动的两声轻笃；每幅插画动作完成一声叮；收尾放大一声低音。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  for (const [i, at] of [0.1, 4, 8, 12].entries()) {
    synth.knock(fx, { at: at + 0.6, gain: 0.34, seed: i + 1 });
    synth.knock(fx, { at: at + 0.2, gain: 0.1, seed: i + 11, pan: -0.4 });
    synth.knock(fx, { at: at + 1.1, gain: 0.1, seed: i + 21, pan: 0.4 });
  }
  // 文件一本本立进架子、文具一件件进笔袋
  for (let i = 0; i < 5; i++) synth.knock(fx, { at: cues['归档'][0] + 0.45 + i * 0.22, gain: 0.09, seed: 40 + i });
  for (let i = 0; i < 6; i++) synth.knock(fx, { at: cues['收笔'][0] + 0.5 + i * 0.2, gain: 0.07, seed: 50 + i });
  ['理线', '归档', '收笔', '擦桌'].forEach((name, i) => synth.qin(fx, { at: cues[name][1] - 0.25, note: ['C6', 'D6', 'E6', 'G6'][i], dur: 0.8, gain: 0.13, bright: 0.95, vibrato: 0 }));
  synth.qin(fx, { at: cues['放大'][0], note: 'C2', dur: 1.2, gain: 0.2, bright: 0.3, vibrato: 0 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

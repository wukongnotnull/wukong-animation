// 音效：笔尖在玻璃屏上写字的极轻沙沙（只在落笔书写的时段），每组笔画起笔的轻点，结论写出、圈重点各一声。
export default async function ({ synth, duration, outDir, cues }) {
  const rub = synth.buffer(duration);
  const writing = [[0.15, 4.85], [5.7, 9.25], [10.15, 14.75], [15.55, 17.9]];
  writing.forEach(([from, to], i) => synth.water(rub, { from, to, gain: 0.012, fade: 0.25, drops: 0, seed: 30 + i }));
  const fx = synth.buffer(duration);
  const taps = [0.15, 0.95, 1.25, 2.3, 3.3, 3.95, 4.3, 5.7, 6.7, 7.6, 8.2, 10.15, 10.8, 12.0, 12.7, 13.6, 14.4];
  taps.forEach((at, i) => synth.knock(fx, { at, gain: 0.045, seed: i + 11, pan: (i % 3) * 0.25 - 0.25 }));
  synth.knock(fx, { at: cues['结论'][0], gain: 0.11 });
  synth.knock(fx, { at: cues['圈'][1], gain: 0.08, seed: 50 });
  return [
    { file: synth.writeWav(rub, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

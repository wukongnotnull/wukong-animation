// 音效：扫描仪每圈一声短促的"嘀"，测量完成各一声。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration);
  for (let t = 0.4; t < 9; t += 1.25) synth.qin(fx, { at: t, note: 'B6', dur: 0.08, gain: 0.05, bright: 1 });
  synth.qin(fx, { at: 9.5, note: 'E6', dur: 0.3, gain: 0.07, bright: 1 });
  synth.qin(fx, { at: 10.1, note: 'G6', dur: 0.3, gain: 0.07, bright: 1 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

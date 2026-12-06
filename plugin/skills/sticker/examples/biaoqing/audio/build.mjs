// 音效：每张贴纸弹出一声"啵"，大贴纸贴上一声"啪"。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  for (let i = 0; i < 6; i++) synth.qin(fx, { at: 0.5 + i * 0.36, note: ['E6', 'G6', 'A6', 'C7', 'A6', 'G6'][i], dur: 0.08, gain: 0.07, bright: 1 });
  synth.knock(fx, { at: cues['明天见'][0], gain: 0.3 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

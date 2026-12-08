// 音效：气泡"啵"、咬一口"咔"、星星"叮"。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  synth.qin(fx, { at: 1.7, note: 'A6', dur: 0.1, gain: 0.08, bright: 1 });
  for (let i = 0; i < 4; i++) synth.qin(fx, { at: 4.5 + i * 0.15, note: ['E6', 'G6', 'B6', 'E7'][i], dur: 0.2, gain: 0.06, bright: 1 });
  synth.knock(fx, { at: cues['咬'][0], gain: 0.25 });
  for (let i = 0; i < 3; i++) synth.qin(fx, { at: 12.0 + i * 0.12, note: ['C6', 'E6', 'G6'][i], dur: 0.3, gain: 0.08, bright: 1 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

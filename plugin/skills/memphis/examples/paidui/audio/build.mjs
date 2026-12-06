// 音效：图形弹出的啵啵声。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration);
  for (let i = 0; i < 8; i++) synth.qin(fx, { at: 0.35 + i * 0.18, note: ['C6', 'E6', 'G6', 'A6'][i % 4], dur: 0.08, gain: 0.08, bright: 1 });
  for (let i = 0; i < 4; i++) synth.qin(fx, { at: 8.2 + i * 0.3, note: ['G5', 'B5', 'D6', 'G6'][i], dur: 0.1, gain: 0.08, bright: 1 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

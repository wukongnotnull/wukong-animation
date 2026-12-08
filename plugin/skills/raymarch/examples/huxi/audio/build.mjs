// 音效：四个球落地的软"嘭"、圆环长出的一声轻响。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration);
  for (let i = 0; i < 4; i++) synth.knock(fx, { at: 0.3 + i * 0.45 + 0.78, gain: 0.14, seed: i + 1 });
  synth.qin(fx, { at: 8.7, note: 'C6', dur: 0.8, gain: 0.07, bright: 0.9 });
  synth.reverb(fx, { mix: 0.3 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

// 音效：毛毡片滑入、花弹出的轻「噗」，雨滴「滴答」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration), r = synth.rng(57);
  [0.9, 1.35, 1.8].forEach((at, i) => synth.knock(fx, { at, gain: 0.18, seed: i + 1 }));
  for (let i = 0; i < 10; i++) synth.qin(fx, { at: 8.4 + r() * 2.6, note: ['E6', 'G6', 'B6'][i % 3], dur: 0.12, gain: 0.03, bright: 1, vibrato: 0, pan: r() - 0.5 });
  [10.0, 10.25, 10.5, 10.75, 11.0, 11.25].forEach((at, i) => synth.knock(fx, { at: at + 0.1, gain: 0.1, seed: 10 + i }));
  synth.reverb(fx, { mix: 0.2 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

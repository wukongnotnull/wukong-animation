// 音效：地形与体块落位的轻「嗒」，日照扫过的极低长音。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration);
  [0.4, 0.85, 1.3, 1.75, 2.2, 2.8].forEach((at, i) => synth.knock(fx, { at: at + 0.5, gain: 0.12, seed: i + 1 }));
  [4.2, 4.7, 5.2, 5.7, 6.2, 8.0].forEach((at, i) => synth.knock(fx, { at: at + 0.6, gain: 0.15, seed: 10 + i }));
  synth.qin(fx, { at: 11.6, note: 'A1', dur: 3.4, gain: 0.12, bright: 0.2, vibrato: 0.05 });
  synth.reverb(fx, { mix: 0.3 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

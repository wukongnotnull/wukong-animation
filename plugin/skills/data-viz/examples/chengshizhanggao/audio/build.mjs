// 音效：注释出现的「叮」，柱子长到位的轻「嗒」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration);
  [5.5, 6.5].forEach((at) => synth.qin(fx, { at, note: 'A5', dur: 0.6, gain: 0.05, bright: 1, vibrato: 0 }));
  [0, 1, 2, 3, 4].forEach((i) => synth.knock(fx, { at: 7.5 + 1.4 + i * 0.15, gain: 0.1, seed: i + 1 }));
  synth.reverb(fx, { mix: 0.2 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

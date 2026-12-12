// 音效：卡片弹出的轻「嗒」，三十周年的「叮」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration);
  [4.2, 5.6, 8.2, 9.8].forEach((at, i) => synth.knock(fx, { at: at + 0.15, gain: 0.14, seed: i + 1 }));
  synth.qin(fx, { at: 11.95, note: 'G6', dur: 1.2, gain: 0.07, bright: 1 });
  synth.reverb(fx, { mix: 0.2 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

// 音效：词与贴纸弹出的「啵」、开关的「咔」、电池充满的「叮叮」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration);
  const pop = (at, note = 'A5') => synth.qin(fx, { at, note, dur: 0.2, gain: 0.05, bright: 1, slide: 3, vibrato: 0 });
  [0.15, 0.4, 0.7, 0.8].forEach((t) => pop(t)); [3.6, 3.9, 4.15, 4.4, 4.6].forEach((t) => pop(t, 'C6')); [7.6, 7.9, 8.15, 8.4, 8.6].forEach((t) => pop(t, 'D6')); [11.6, 11.85, 12.1, 12.4].forEach((t) => pop(t, 'E6'));
  synth.knock(fx, { at: 9.3, gain: 0.18, seed: 3 });
  synth.qin(fx, { at: 13.7, note: 'C6', dur: 0.4, gain: 0.06, bright: 1 }); synth.qin(fx, { at: 13.85, note: 'G6', dur: 0.8, gain: 0.06, bright: 1 });
  synth.reverb(fx, { mix: 0.15 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

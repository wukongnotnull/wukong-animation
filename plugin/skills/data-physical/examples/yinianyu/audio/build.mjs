// 音效：每根柱子升到位一声轻「嗒」（音高逐根升高），峰值变色「叮」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration);
  const notes = ['F4', 'G4', 'A4', 'A#4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'A#5', 'C6'];
  notes.forEach((n, i) => synth.qin(fx, { at: 4.6 + i * 0.3, note: n, dur: 0.25, gain: 0.04, bright: 0.7, vibrato: 0 }));
  synth.qin(fx, { at: 8.5, note: 'F6', dur: 1.2, gain: 0.07, bright: 1 });
  synth.reverb(fx, { mix: 0.25 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

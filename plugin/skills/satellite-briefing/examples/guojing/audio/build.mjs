// 音效：读数刷新的短「滴」，目标锁定的两声上行「嘟——」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration);
  [0.9, 4.6, 5.8, 7.0, 8.8, 9.2].forEach((at) => synth.qin(fx, { at, note: 'E6', dur: 0.08, gain: 0.04, bright: 1, vibrato: 0 }));
  synth.qin(fx, { at: 9.6, note: 'A5', dur: 0.3, gain: 0.06, bright: 1, vibrato: 0 });
  synth.qin(fx, { at: 9.9, note: 'D6', dur: 0.9, gain: 0.06, bright: 1, vibrato: 0 });
  synth.reverb(fx, { mix: 0.2 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

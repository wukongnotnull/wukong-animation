// 音效：爬行的「咕叽」（低音向下滑），花开与片名的「啵」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration);
  for (const at of [1.0, 2.4, 3.6, 12.2]) synth.qin(fx, { at, note: 'A3', dur: 0.3, gain: 0.08, bright: 0.3, slide: -5, vibrato: 0 });
  synth.qin(fx, { at: 8.6, note: 'E6', dur: 0.3, gain: 0.07, bright: 1, slide: 4, vibrato: 0 });
  synth.qin(fx, { at: 13.2, note: 'G6', dur: 0.3, gain: 0.07, bright: 1, slide: 4, vibrato: 0 });
  synth.reverb(fx, { mix: 0.15 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

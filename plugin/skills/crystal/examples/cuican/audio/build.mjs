// 音效：亮起时一声清响，变色时各一声。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration);
  for (const [at, n] of [[0.5, 'E6'], [7.8, 'C#7'], [9.6, 'A6'], [11.4, 'E7']]) { synth.qin(fx, { at, note: n, dur: 1.2, gain: 0.06, bright: 1 }); synth.qin(fx, { at: at + 0.03, note: 'A7', dur: 0.6, gain: 0.03, bright: 1 }); }
  synth.reverb(fx, { mix: 0.4 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

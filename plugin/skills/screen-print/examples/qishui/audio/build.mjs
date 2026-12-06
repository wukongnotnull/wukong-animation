// 音效：每一版刮墨的沙沙声（压低的流水声）。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration);
  for (const [a, b] of [[0.4, 2.6], [4.3, 6.5], [8.2, 10.0], [11.7, 13.7]]) synth.water(fx, { from: a, to: b, gain: 0.08 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

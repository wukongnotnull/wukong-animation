// 音效：每版印刷时滚筒的沙沙声。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration);
  for (const [a, b] of [[0.2, 1.8], [4.3, 6.4], [8.2, 10.0]]) synth.water(fx, { from: a, to: b, gain: 0.08 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

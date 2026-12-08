// 音效：拓印与每次换版时马连蹭纸的沙沙声；下刀的笃笃声（跟着各段排刀）；刻字落定一声。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  for (const [a, b] of [[0.3, 1.7], [4, 5.2], [8, 9.1], [11.5, 12.6]]) synth.water(fx, { from: a, to: b, gain: 0.07, fade: 0.25, drops: 0 });
  const r = synth.rng(76);
  for (const [a, b, step] of [[1.5, 3.8, 0.21], [4.9, 7.5, 0.18], [8.8, 10.6, 0.24]]) {
    for (let t = a; t < b; t += step * (0.8 + 0.4 * r())) synth.knock(fx, { at: t, gain: 0.05 + 0.04 * r(), seed: Math.round(t * 100) });
  }
  synth.knock(fx, { at: cues['刻字'][1], gain: 0.3 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

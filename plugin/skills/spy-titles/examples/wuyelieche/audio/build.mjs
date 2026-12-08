// 音效：铁轨的咔嗒声（前两镜，由远及近）、立柱掠过的两声、片名色条落定的一记重击。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  for (let t = 0.8, i = 0; t < 7.6; t += 0.62, i++) {
    const g = 0.05 + 0.06 * Math.min(1, t / 4);
    synth.knock(fx, { at: t, gain: g, seed: i * 2 + 1, pan: -0.3 });
    synth.knock(fx, { at: t + 0.13, gain: g * 0.8, seed: i * 2 + 2, pan: 0.3 });
  }
  for (const at of [5.7, 6.65]) synth.knock(fx, { at, gain: 0.18, seed: 9 });
  synth.knock(fx, { at: cues['片名'][0], gain: 0.5 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

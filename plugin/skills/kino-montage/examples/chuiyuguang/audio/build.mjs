// 音效：两记落锤（重击 + 火花的碎响）、片名一记重击。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  for (const name of ['落锤一', '落锤二']) {
    const at = cues[name][0];
    synth.knock(fx, { at, gain: 0.6, seed: 3 });
    for (let i = 0; i < 6; i++) synth.knock(fx, { at: at + 0.05 + i * 0.045, gain: 0.05, seed: 20 + i, pan: i % 2 ? 0.4 : -0.4 });
  }
  synth.knock(fx, { at: cues['片名'][0], gain: 0.5 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

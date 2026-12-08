// 音效：落地一声笃、欢呼时的两声。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: cues['落地'][0], gain: 0.4 });
  for (const at of [12.95, 13.55]) synth.knock(fx, { at, gain: 0.15, seed: Math.round(at * 10) });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

// 音效：每刷一版一声轻"嚓"（短促的笃），落印一声重笃。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  for (const at of [0.4, 2.3, 4.7, 5.6, 6.4, 8.4]) synth.knock(fx, { at, gain: 0.12, seed: Math.round(at * 7) });
  synth.knock(fx, { at: cues['落印'][0], gain: 0.55 });
  synth.reverb(fx, { mix: 0.15 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

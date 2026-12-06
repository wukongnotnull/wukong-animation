// 音效：每个形落地一声笃。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration);
  [0, 0.25, 0.5, 0.75, 0.9, 1.0].forEach((d, i) => synth.knock(fx, { at: 1.5 + d, gain: 0.25, seed: i + 1 }));
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

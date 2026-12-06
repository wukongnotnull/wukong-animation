// 音效：落字时每字一声轻笃。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration);
  [0.55, 0.95, 1.35].forEach((at, i) => synth.knock(fx, { at, gain: 0.2, seed: i + 1 }));
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

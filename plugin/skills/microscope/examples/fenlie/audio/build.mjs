// 音效：换物镜的"咔嗒"、对焦旋钮的轻响。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: cues['换倍率'][0], gain: 0.28 });
  synth.knock(fx, { at: cues['换倍率'][0] + 0.06, gain: 0.14, seed: 9 });
  for (let i = 0; i < 6; i++) synth.knock(fx, { at: 0.4 + i * 0.35, gain: 0.04, seed: i + 3 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

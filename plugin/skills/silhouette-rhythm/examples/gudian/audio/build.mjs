// 音效：开头两声碰槌起拍、人群每次落地的闷响、收槌的一记重音。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: 0.15, gain: 0.12, seed: 2, pan: -0.2 });
  synth.knock(fx, { at: 0.37, gain: 0.14, seed: 3, pan: 0.2 });
  for (let b = 15; b <= 20; b++) synth.knock(fx, { at: b * 0.6 + 0.31, gain: 0.13, seed: b, pan: b % 2 ? -0.3 : 0.3 });
  synth.knock(fx, { at: cues['收槌'][0], gain: 0.4, seed: 9 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

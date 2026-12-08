// 环境声：很轻的街道底噪；音效：针管笔起一组线、马克笔每换一块颜色起笔的轻"嗒"，高光笔点下去的几声，落款一声。
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.022, drops: 0 });
  const fx = synth.buffer(duration);
  const taps = [4.1, 4.7, 4.9, 5.6, 6.1, 8.0, 8.3, 8.6, 11.5, 11.9, 12.3, 13.1];
  taps.forEach((at, i) => synth.knock(fx, { at, gain: 0.08, seed: i + 21, pan: (i % 3) * 0.3 - 0.3 }));
  [0.5, 1.2, 1.9, 2.6].forEach((at, i) => synth.knock(fx, { at, gain: 0.05, seed: i + 5, pan: i * 0.2 - 0.3 }));
  [9.4, 9.55, 9.7, 13.6, 13.72, 13.84].forEach((at, i) => synth.knock(fx, { at, gain: 0.05, seed: i + 60 }));
  synth.knock(fx, { at: cues['落款'][0], gain: 0.12 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

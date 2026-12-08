// 音效：金线画出时很轻的沙沙、扇片展开与楼层升起的轻「嗒」、喷泉水声、定版时一声低沉的「咚」。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  synth.water(fx, { from: 0.2, to: 1.9, gain: 0.04, fade: 0.4, drops: 0, seed: 3 });
  for (let i = 0; i < 8; i++) synth.knock(fx, { at: 1.0 + i * 0.22, gain: 0.05, seed: 10 + i, pan: (i % 2 ? 1 : -1) * 0.2 * (i / 8) });
  for (let i = 0; i < 9; i++) synth.knock(fx, { at: 5.1 + i * 0.22, gain: 0.06, seed: 30 + i });
  synth.water(fx, { from: 8.6, to: 11.6, gain: 0.08, fade: 0.6, drops: 1.5, seed: 5 });
  synth.water(fx, { from: 11.6, to: 13.0, gain: 0.035, fade: 0.3, drops: 0, seed: 7 });
  synth.knock(fx, { at: cues['定版'][0], gain: 0.35, seed: 9 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

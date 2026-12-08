// 环境声：夜里的水声——芦苇荡时很轻，过桥时最响。音效：开头与题字的刮擦沙沙声、狐狸很轻的脚步、亮灯一声。
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: 5, gain: 0.05, fade: 1.2, drops: 0.3, seed: 3 });
  synth.water(amb, { from: 7.2, to: 12.4, gain: 0.16, fade: 1.6, drops: 1.2, seed: 5 });
  const fx = synth.buffer(duration);
  synth.water(fx, { from: 0.1, to: 1.9, gain: 0.08, fade: 0.3, drops: 0, seed: 11 });
  synth.water(fx, { from: cues['题字'][0], to: cues['题字'][1], gain: 0.07, fade: 0.25, drops: 0, seed: 13 });
  const r = synth.rng(78);
  for (let t = 1.9; t < 13.3; t += 0.27 * (0.9 + 0.2 * r())) synth.knock(fx, { at: t, gain: (t > 8.2 && t < 11.4 ? 0.06 : 0.025) + 0.012 * r(), seed: Math.round(t * 100), pan: -0.1 });
  synth.knock(fx, { at: cues['亮灯'][0], gain: 0.1 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

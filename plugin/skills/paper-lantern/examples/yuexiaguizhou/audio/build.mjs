// 音效：灯芯点着时的一声轻「笃」与细微的嘶声、前景划过的纸声、小船过桥时的水声、归鸟振翅的轻响、定版时一声低沉的「咚」。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: 0.6, gain: 0.08, seed: 2 });
  synth.water(fx, { from: 0.6, to: 3.4, gain: 0.02, fade: 0.8, drops: 0, seed: 3 });
  for (const at of [3.5, 7.5, 11.5]) synth.water(fx, { from: at, to: at + 1, gain: 0.035, fade: 0.35, drops: 0, seed: Math.round(at * 10) });
  synth.water(fx, { from: 7.8, to: 11.4, gain: 0.07, fade: 0.8, drops: 1.2, seed: 5 });
  for (let i = 0; i < 6; i++) synth.knock(fx, { at: 12.0 + i * 0.32, gain: 0.025, seed: 20 + i, pan: 0.5 - i * 0.18 });
  synth.knock(fx, { at: cues['定版'][0], gain: 0.3, seed: 9 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

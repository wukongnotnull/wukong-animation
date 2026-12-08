// 音效：闹钟铃声（两只铃交替的高音，拍下即停）、「啪」、转场的网点沙沙、热气的嘶声、「早」的一声轻响。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  const slap = cues['啪'][0];
  for (let t = 0.2, i = 0; t < slap; t += 0.06, i++) synth.qin(fx, { at: t, note: i % 2 ? 'E6' : 'G6', dur: 0.12, gain: 0.07 * Math.min(1, t / 0.4), bright: 1, vibrato: 0, pan: i % 2 ? 0.3 : -0.3 });
  synth.knock(fx, { at: slap, gain: 0.6, seed: 5 });
  synth.knock(fx, { at: slap + 0.02, gain: 0.35, seed: 6 });
  for (const at of [4, 8, 11.5]) synth.water(fx, { from: at, to: at + 0.8, gain: 0.05, fade: 0.25, drops: 0, seed: Math.round(at * 10) });
  synth.water(fx, { from: 8.3, to: 11.5, gain: 0.035, fade: 0.8, drops: 0, seed: 9 });
  synth.knock(fx, { at: cues['早'][0], gain: 0.12, seed: 7 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

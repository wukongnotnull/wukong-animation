// 音效：布线时一串很轻的「嗒」（每条线一下）、按键的「咔」、亮点跑动的细嘶声、引脚亮起的一串高音「嘀」、
// 指示灯亮起各一声、定版时一声低沉的「咚」。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  for (let i = 0; i < 24; i++) synth.knock(fx, { at: 0.45 + i * 0.11, gain: 0.03, seed: 10 + i, pan: ((i % 5) - 2) * 0.15 });
  synth.knock(fx, { at: 5.0, gain: 0.32, seed: 3 });
  synth.knock(fx, { at: 5.6, gain: 0.12, seed: 4 });
  synth.water(fx, { from: 5.2, to: 8.6, gain: 0.025, fade: 0.4, drops: 0, seed: 5 });
  for (let i = 0; i < 12; i++) synth.qin(fx, { at: 8.65 + i * 0.11, note: synth.freq('C6') * 2 ** ((i % 6) / 12), dur: 0.25, gain: 0.035, bright: 1, vibrato: 0, pan: i % 2 ? 0.3 : -0.3 });
  for (let i = 0; i < 8; i++) synth.qin(fx, { at: 11.0 + i * 0.16, note: ['C6', 'D6', 'E6', 'G6', 'A6', 'C7', 'D7', 'E7'][i], dur: 0.4, gain: 0.04, bright: 1, vibrato: 0, pan: -0.4 + i * 0.1 });
  synth.knock(fx, { at: cues['定版'][0], gain: 0.3, seed: 9 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

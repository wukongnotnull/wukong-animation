// 音效：翻牌的「嗒」、每一步的脚步、骑车时链条的细响、箭头亮起的三声提示音（亮、灭、再亮只响亮的两下加一声确认）。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  for (const at of [0.3, 0.6, 0.9, 1.2, 1.5, 6.6, 8.4, 9.6, 10.8]) synth.knock(fx, { at, gain: 0.16, seed: Math.round(at * 10) });
  for (let i = 1; i <= 12; i++) synth.knock(fx, { at: 3.6 + i * 0.3, gain: 0.07, seed: 20 + i, pan: i % 2 ? 0.15 : -0.15 });
  for (let t = 7.9; t < 11.4; t += 0.15) synth.knock(fx, { at: t, gain: 0.025, seed: Math.round(t * 100) });
  const lit = cues['亮灯'][0];
  synth.qin(fx, { at: lit, note: 'E6', dur: 0.25, gain: 0.16, bright: 1, vibrato: 0 });
  synth.qin(fx, { at: lit + 0.6, note: 'G6', dur: 0.6, gain: 0.16, bright: 1, vibrato: 0 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

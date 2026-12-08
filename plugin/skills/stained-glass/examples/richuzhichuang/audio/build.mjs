// 音效：铅条描出时很轻的沙沙、玻璃一圈圈亮起时清脆的「叮」、光带扫过的一阵细响、定版时一声低沉的「咚」。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  synth.water(fx, { from: 0.3, to: 3.4, gain: 0.03, fade: 0.6, drops: 0, seed: 3 });
  const tings = ['D6', 'F#6', 'A6', 'B6', 'D7', 'E7', 'F#7'];
  tings.forEach((note, i) => synth.qin(fx, { at: 4.7 + i * 0.4, note, dur: 1.4, gain: 0.05, bright: 1, vibrato: 0, pan: (i % 2 ? 1 : -1) * 0.3 }));
  synth.water(fx, { from: 8.4, to: 11.2, gain: 0.025, fade: 0.8, drops: 0, seed: 5 });
  synth.knock(fx, { at: cues['定版'][0], gain: 0.3, seed: 9 });
  synth.reverb(fx, { mix: 0.3, size: 0.8 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

// 音效：玻璃的清脆一响——透镜入画、三张卡片到位、横条落下。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration);
  const ding = (at, note, gain = 0.08) => { synth.qin(fx, { at, note, dur: 0.9, gain, bright: 1 }); synth.qin(fx, { at: at + 0.02, note: 'B6', dur: 0.5, gain: gain * 0.5, bright: 1 }); };
  ding(0.5, 'E6'); ding(8.6, 'G#6', 0.06); ding(8.9, 'B6', 0.06); ding(9.2, 'E7', 0.06); ding(12.1, 'E6');
  synth.reverb(fx, { mix: 0.3 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

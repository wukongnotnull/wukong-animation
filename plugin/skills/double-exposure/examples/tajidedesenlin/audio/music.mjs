// 配乐：缓慢、空灵的拨弦，A 小调到 F 大调，60 BPM；长余音、稀疏，像回忆。叠化成夜海时转到 F 大调，片名时一个高音。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 60, meter: [4, 4], offset: 0.5, sections: [{ name: '剪影', start: 0.5, end: 3.5 }, { name: '森林', start: 3.5, end: 7.5 }, { name: '飞鸟', start: 7.5, end: 11 }, { name: '夜海', start: 11, end: duration }], hits: [{ name: '片名', at: 12.9 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const prog = [['A2', 'E3', 'C4'], ['F2', 'C3', 'A3'], ['C3', 'G3', 'E4'], ['G2', 'D3', 'B3']];
  beats.forEach((at, i) => {
    if (at > duration - 2.5) return;
    if (i % 4 === 0) prog[(i >> 2) % 4].forEach((note, k) => synth.qin(bgm, { at: at + k * 0.6, note, dur: 5, gain: 0.13, bright: 0.35, vibrato: 0.15, pan: (k - 1) * 0.35 }));
    if (i % 4 === 2) synth.qin(bgm, { at, note: ['E4', 'C5', 'G4', 'D5'][(i >> 2) % 4], dur: 3.5, gain: 0.07, bright: 0.6, vibrato: 0.25, pan: 0.2 });
  });
  synth.qin(bgm, { at: 12.9, note: 'A5', dur: 2.6, gain: 0.08, bright: 0.7, vibrato: 0.2 });
  synth.reverb(bgm, { mix: 0.45, size: 0.95 });
  synth.writeWav(bgm, out);
  return { grid };
}

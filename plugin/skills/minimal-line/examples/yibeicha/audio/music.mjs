// 配乐：极简的钢琴式拨弦，C 大调，60 BPM，稀疏长音。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 60, meter: [4, 4], offset: 0.4, sections: [{ name: '杯', start: 0.4, end: 4 }, { name: '热气', start: 4, end: 8 }, { name: '茶叶', start: 8, end: 11.5 }, { name: '小太阳', start: 11.5, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  beats.forEach((at, i) => {
    if (at > duration - 2) return;
    if (i % 2 === 0) synth.qin(bgm, { at, note: ['C4', 'G4', 'E4', 'A4', 'F4', 'C5', 'G4'][(i / 2) % 7], dur: 2.6, gain: 0.12, bright: 0.55, vibrato: 0.1 });
  });
  synth.qin(bgm, { at: 12.4, note: 'E5', dur: 3, gain: 0.12, bright: 0.7 });
  synth.reverb(bgm, { mix: 0.4, size: 0.9 });
  synth.writeWav(bgm, out);
  return { grid };
}

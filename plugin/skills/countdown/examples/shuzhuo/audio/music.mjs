// 配乐：明快的拨弦律动，C 大调，120 BPM（每条正好两小节）；每换一条低音下行一级，最后回到主音。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 120, meter: [4, 4], offset: 0, sections: [{ name: '4', start: 0, end: 4 }, { name: '3', start: 4, end: 8 }, { name: '2', start: 8, end: 12 }, { name: '1', start: 12, end: duration }], hits: [{ name: '放大', at: 14.9 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const bass = ['F2', 'E2', 'D2', 'C2', 'C2'], riff = [['A4', 'C5', 'F5', 'C5'], ['G4', 'B4', 'E5', 'B4'], ['F4', 'A4', 'D5', 'A4'], ['E4', 'G4', 'C5', 'G4'], ['E4', 'G4', 'C5', 'E5']];
  beats.forEach((at, i) => {
    if (at > duration - 1.1) return;
    const sec = Math.min(4, Math.floor(i / 8));
    if (i % 2 === 0) synth.qin(bgm, { at, note: bass[sec], dur: 0.9, gain: 0.17, bright: 0.4, vibrato: 0 });
    synth.qin(bgm, { at, note: riff[sec][i % 4], dur: 0.45, gain: 0.1, bright: 0.85, vibrato: 0, pan: i % 2 ? 0.3 : -0.3 });
    if (i % 2 === 1) synth.qin(bgm, { at: at + 0.25, note: riff[sec][(i + 2) % 4], dur: 0.3, gain: 0.06, bright: 0.9, vibrato: 0 });
  });
  for (const [note, gain] of [['C3', 0.18], ['G4', 0.1], ['C5', 0.1], ['E5', 0.08]]) synth.qin(bgm, { at: 16, note, dur: 1, gain, bright: 0.7, vibrato: 0 });
  synth.reverb(bgm, { mix: 0.15, size: 0.6 });
  synth.writeWav(bgm, out);
  return { grid };
}

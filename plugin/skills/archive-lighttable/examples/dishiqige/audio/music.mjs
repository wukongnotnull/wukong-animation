// 配乐：安静的回忆感，F 大调，72 BPM；柔和的分解和弦，翻正与放大处各一记长和弦。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 72, meter: [4, 4], offset: 0.2, sections: [{ name: '灯箱', start: 0.2, end: 4 }, { name: '放大镜', start: 4, end: 8 }, { name: '翻正', start: 8, end: 12 }, { name: '放大', start: 12, end: duration }], hits: [{ name: '拿起', at: 14.2 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const chords = [['F3', 'A3', 'C4', 'E4'], ['D3', 'F3', 'A3', 'C4'], ['A#2', 'D3', 'F3', 'A3'], ['C3', 'E3', 'G3', 'A#3']];
  beats.forEach((at, i) => {
    if (at > 14.0) return;
    const ch = chords[Math.floor(i / 4) % chords.length];
    synth.qin(bgm, { at, note: ch[i % 4], dur: 2.2, gain: 0.1, bright: 0.55, vibrato: 0.15, pan: (i % 4) * 0.2 - 0.3 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: ch[0].replace(/\d/, (d) => String(+d - 1)), dur: 3, gain: 0.12, bright: 0.3, vibrato: 0 });
  });
  const melody = [[4.2, 'C5'], [5.0, 'A4'], [5.8, 'F4'], [6.6, 'G4'], [8.7, 'A4'], [9.5, 'C5'], [10.3, 'D5'], [11.1, 'C5']];
  for (const [at, note] of melody) synth.qin(bgm, { at, note, dur: 1.6, gain: 0.09, bright: 0.75, vibrato: 0.35 });
  ['F2', 'C3', 'F3', 'A3', 'C4', 'E4', 'G4'].forEach((note, j) => synth.qin(bgm, { at: 14.2 + j * 0.06, note, dur: 3.8, gain: 0.11, bright: 0.65, vibrato: 0.25 }));
  synth.reverb(bgm, { mix: 0.3, size: 0.8 });
  synth.writeWav(bgm, out);
  return { grid };
}

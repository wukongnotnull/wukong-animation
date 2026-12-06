// 配乐：从容的爵士感拨弦，F 大调，88 BPM，摇摆的分解和弦。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 88, meter: [4, 4], offset: 0.3, sections: [{ name: '跨页', start: 0.3, end: 4 }, { name: '大图', start: 4, end: 8 }, { name: '正文', start: 8, end: 11.5 }, { name: '引文', start: 11.5, end: duration }], hits: [] };
  const { bars } = synth.grid({ ...grid, duration });
  const chords = [['F3', 'A3', 'C4', 'E4'], ['D3', 'F3', 'A3', 'C4'], ['G3', 'A#3', 'D4', 'F4'], ['C3', 'E3', 'G3', 'A#3']];
  bars.forEach((at, i) => {
    if (at > duration - 2) return;
    chords[i % 4].forEach((n, k) => synth.qin(bgm, { at: at + k * 0.34 + (k % 2 ? 0.08 : 0), note: n, dur: 1.6, gain: 0.13, bright: 0.55, vibrato: 0.15 }));
    synth.qin(bgm, { at: at + 1.9, note: ['A4', 'C5', 'D5', 'G4'][i % 4], dur: 1.2, gain: 0.1, bright: 0.7, vibrato: 0.3 });
  });
  synth.reverb(bgm, { mix: 0.25 });
  synth.writeWav(bgm, out);
  return { grid };
}

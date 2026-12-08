// 配乐：庄重而明亮的拨弦（像竖琴与诗琴），D 多利亚调式，72 BPM；四拍一组分解和弦，末段高音收住。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 72, meter: [4, 4], offset: 0.3, sections: [{ name: '首字', start: 0.3, end: 4 }, { name: '缠枝', start: 4, end: 8 }, { name: '画心', start: 8, end: 11.5 }, { name: '全页', start: 11.5, end: duration }], hits: [{ name: '高光', at: 11.8 }] };
  const { bars } = synth.grid({ ...grid, duration });
  const chords = [['D3', 'A3', 'F4', 'D4'], ['C3', 'G3', 'E4', 'C4'], ['A#2', 'F3', 'D4', 'A#3'], ['C3', 'G3', 'E4', 'B3']];
  bars.forEach((at, i) => {
    if (at > duration - 2.2) return;
    const ch = chords[i % chords.length];
    ch.forEach((note, k) => synth.qin(bgm, { at: at + k * 0.42, note, dur: 3.2, gain: k ? 0.12 : 0.17, bright: 0.55, vibrato: 0.08, pan: (k - 1.5) * 0.25 }));
    if (i >= 1) synth.qin(bgm, { at: at + 1.66, note: ['A4', 'G4', 'F4', 'E4'][i % 4], dur: 1.8, gain: 0.09, bright: 0.75, vibrato: 0.12 });
  });
  synth.qin(bgm, { at: 11.8, note: 'D5', dur: 3, gain: 0.12, bright: 0.8 });
  synth.qin(bgm, { at: 12.6, note: 'A4', dur: 2.4, gain: 0.08, bright: 0.7 });
  synth.reverb(bgm, { mix: 0.38, size: 0.9 });
  synth.writeWav(bgm, out);
  return { grid };
}

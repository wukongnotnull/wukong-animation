// 配乐：古琴式拨弦，G 宫五声音阶，60 BPM，一小节一两个音，留出空拍。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 60, meter: [4, 4], offset: 0.5, sections: [{ name: '勾线', start: 0.5, end: 4 }, { name: '设色', start: 4, end: 11.5 }, { name: '落款', start: 11.5, end: duration }], hits: [{ name: '落印', at: 13.6 }] };
  const notes = [[0.5, 'G3', 6], [2.5, 'D4', 4], [4.5, 'E4', 5], [6.5, 'A3', 5], [8.5, 'B3', 4], [9.5, 'D4', 4], [11.5, 'G3', 6], [13.6, 'D3', 6]];
  notes.forEach(([at, note, dur], i) => synth.qin(bgm, { at, note, dur, gain: 0.32, pan: i % 2 ? 0.2 : -0.2, bright: 0.45 }));
  synth.reverb(bgm, { mix: 0.3 });
  synth.writeWav(bgm, out);
  return { grid };
}

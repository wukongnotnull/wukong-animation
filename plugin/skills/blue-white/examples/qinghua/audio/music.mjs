// 配乐：清冷的拨弦，D 羽调五声，66 BPM，长余音。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 66, meter: [4, 4], offset: 0.3, sections: [{ name: '描纹', start: 0.3, end: 4.5 }, { name: '分水', start: 4.5, end: 8.5 }, { name: '转瓶', start: 8.5, end: 12 }, { name: '题名', start: 12, end: duration }], hits: [{ name: '款识', at: 13.6 }] };
  const notes = [[0.3, 'D4', 5], [1.2, 'A4', 3], [2.1, 'G4', 3], [3.0, 'E4', 4], [4.6, 'C4', 5], [6.4, 'D4', 4], [8.5, 'A3', 5], [9.4, 'C4', 3], [10.3, 'D4', 4], [12.0, 'E4', 4], [13.6, 'D3', 6]];
  notes.forEach(([at, note, dur], i) => synth.qin(bgm, { at, note, dur, gain: 0.3, bright: 0.65, pan: i % 2 ? 0.25 : -0.25 }));
  synth.reverb(bgm, { mix: 0.35, size: 0.85 });
  synth.writeWav(bgm, out);
  return { grid };
}

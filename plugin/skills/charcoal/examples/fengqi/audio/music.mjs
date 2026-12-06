// 配乐：低沉的拨弦长音，D 小调色彩的五声（D F G A C），56 BPM；题字时一记低音。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 56, meter: [4, 4], offset: 0.3, sections: [{ name: '起笔', start: 0.3, end: 4 }, { name: '风云', start: 4, end: 11.5 }, { name: '题字', start: 11.5, end: duration }], hits: [{ name: '题字', at: 12.0 }] };
  const notes = [[0.3, 'D2', 7], [1.5, 'A2', 5], [4.0, 'F3', 5], [5.6, 'D3', 5], [7.2, 'C3', 4], [8.4, 'G2', 5], [9.8, 'A2', 4], [12.0, 'D2', 6], [12.6, 'A3', 4]];
  notes.forEach(([at, note, dur], i) => synth.qin(bgm, { at, note, dur, gain: 0.34, bright: 0.25, vibrato: 0.3, pan: i % 2 ? 0.2 : -0.2 }));
  synth.reverb(bgm, { mix: 0.35, size: 0.85 });
  synth.writeWav(bgm, out);
  return { grid };
}

// 配乐：西域风的拨弦与长音，E 商调，60 BPM；灯照、榜题处各一个低音。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 60, meter: [4, 4], offset: 0.5, sections: [{ name: '灯照', start: 0.5, end: 4 }, { name: '飞天', start: 4, end: 11.5 }, { name: '榜题', start: 11.5, end: duration }], hits: [{ name: '榜题', at: 12.0 }] };
  const notes = [[0.5, 'E3', 6], [1.8, 'B3', 4], [3.0, 'D4', 4], [4.2, 'E4', 3], [5.0, 'F#4', 3], [6.0, 'B3', 4], [7.4, 'A3', 4], [8.6, 'D4', 3], [9.6, 'E4', 4], [12.0, 'E2', 5], [12.8, 'B3', 4]];
  notes.forEach(([at, note, dur], i) => synth.qin(bgm, { at, note, dur, gain: 0.3, bright: 0.6, vibrato: 0.9, slide: i % 3 === 1 ? 1 : 0, pan: i % 2 ? 0.3 : -0.3 }));
  synth.reverb(bgm, { mix: 0.4, size: 0.9 });
  synth.writeWav(bgm, out);
  return { grid };
}

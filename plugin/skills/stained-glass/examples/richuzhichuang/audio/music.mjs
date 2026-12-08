// 配乐：像玻璃风铃一样的高音拨弦，D 大调五声，66 BPM，长混响；低音只在每小节落一个根音。
// 前 4 秒只有稀疏的高音（暗中），点亮时高音变密、向上爬；定版落一个开放的大和弦。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 66, meter: [4, 4], offset: 0.4, sections: [{ name: '线稿', start: 0.4, end: 4 }, { name: '点亮', start: 4, end: 8 }, { name: '特写', start: 8, end: 11.5 }, { name: '光斑', start: 11.5, end: duration }], hits: [{ name: '定版', at: 13.6 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const bass = ['D2', 'B1', 'G1', 'A1'];
  const bell = ['A5', 'F#5', 'D6', 'E5', 'B5', 'A5', 'F#6', 'E6', 'D6', 'B5', 'A6', 'F#6'];
  beats.forEach((at, i) => {
    if (at > 13.5) return;
    if (i % 4 === 0) synth.qin(bgm, { at, note: bass[(i / 4) % bass.length], dur: 3.6, gain: 0.16, bright: 0.3, vibrato: 0.1, pan: -0.1 });
    const dense = at > 4.2;
    if (i % 2 === 0 || dense) synth.qin(bgm, { at: at + (i % 2 ? 0.22 : 0), note: bell[i % bell.length], dur: 2.6, gain: dense ? 0.075 : 0.06, bright: 0.95, vibrato: 0.05, pan: ((i % 5) - 2) * 0.15 });
  });
  for (const [n, g] of [['D2', 0.2], ['A3', 0.09], ['D4', 0.1], ['F#4', 0.09], ['A4', 0.08], ['E5', 0.06], ['A5', 0.05]]) synth.qin(bgm, { at: 13.6, note: n, dur: 3, gain: g, bright: 0.8, vibrato: 0.15 });
  synth.reverb(bgm, { mix: 0.42, size: 0.92, damp: 0.3 });
  synth.writeWav(bgm, out);
  return { grid };
}

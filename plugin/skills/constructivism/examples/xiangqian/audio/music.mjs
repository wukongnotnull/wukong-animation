// 配乐：进行曲式的有力节奏，G 小调，116 BPM，重拍低音与上行号角。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 116, meter: [4, 4], offset: 0.2, sections: [{ name: '冲入', start: 0.2, end: 4 }, { name: '向前', start: 4, end: 8 }, { name: '建造', start: 8, end: 11.5 }, { name: '标语', start: 11.5, end: duration }], hits: [{ name: '冲出', at: 4.4 }] };
  const { beats } = synth.grid({ ...grid, duration });
  beats.forEach((at, i) => {
    if (at > duration - 1) return;
    synth.knock(bgm, { at, gain: i % 2 ? 0.1 : 0.22, seed: i });
    if (i % 2 === 0) synth.qin(bgm, { at, note: i % 4 ? 'D3' : 'G2', dur: 0.5, gain: 0.15, bright: 0.6 });
    if (i % 4 === 2) synth.qin(bgm, { at, note: ['G4', 'A#4', 'D5', 'G5'][(i >> 2) % 4], dur: 0.9, gain: 0.13, bright: 0.9 });
  });
  synth.writeWav(bgm, out);
  return { grid };
}

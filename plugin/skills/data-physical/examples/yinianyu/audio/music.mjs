// 配乐：平稳的木质拨弦与轻打击，F 大调，92 BPM，中等混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 92, meter: [4, 4], offset: 0.2, sections: [{ name: '底板', start: 0.2, end: 3.5 }, { name: '升起', start: 3.5, end: 8 }, { name: '七月', start: 8, end: 11.5 }, { name: '一年', start: 11.5, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const CH = [['F3', 'A3', 'C4'], ['D3', 'F3', 'A3'], ['A#2', 'D3', 'F3'], ['C3', 'E3', 'G3']];
  beats.forEach((at, i) => {
    if (at > duration - 1) return;
    const ch = CH[Math.floor(i / 4) % 4];
    synth.qin(bgm, { at, note: ch[(i * 2) % 3], dur: 1.2, gain: 0.07, bright: 0.55, vibrato: 0 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: ch[0].replace('3', '2'), dur: 2.4, gain: 0.12, bright: 0.3 });
    if (i % 2 === 1) synth.knock(bgm, { at, gain: 0.04, seed: i });
  });
  synth.reverb(bgm, { mix: 0.3, size: 0.7 });
  synth.writeWav(bgm, out);
  return { grid };
}

// 配乐：干净的电钢琴式拨弦与轻打击，F 大调，100 BPM，短混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 100, meter: [4, 4], offset: 0.2, sections: [{ name: '一个数', start: 0.2, end: 3.5 }, { name: '十年', start: 3.5, end: 7.5 }, { name: '在哪长', start: 7.5, end: 11.5 }, { name: '从哪来', start: 11.5, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const CH = [['F3', 'A3', 'C4', 'E4'], ['D3', 'F3', 'A3', 'C4'], ['A#2', 'D3', 'F3', 'A3'], ['C3', 'E3', 'G3', 'A#3']];
  beats.forEach((at, i) => {
    if (at > duration - 1) return;
    const ch = CH[Math.floor(i / 4) % 4];
    synth.qin(bgm, { at, note: ch[1 + (i % 3)], dur: 0.9, gain: 0.06, bright: 0.7, vibrato: 0 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: ch[0].replace(/\d/, (d) => String(Number(d) - 1)), dur: 2.2, gain: 0.11, bright: 0.3 });
    if (i % 2 === 1) synth.knock(bgm, { at, gain: 0.035, seed: i });
  });
  synth.reverb(bgm, { mix: 0.22, size: 0.55 });
  synth.writeWav(bgm, out);
  return { grid };
}

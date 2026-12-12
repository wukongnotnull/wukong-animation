// 配乐：松弛的拨弦琶音（带一点滑音）与低音，E 大调，88 BPM，中等混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 88, meter: [4, 4], offset: 0.3, sections: [{ name: '远方', start: 0.3, end: 4 }, { name: '同行', start: 4, end: 8 }, { name: '尘土', start: 8, end: 11.5 }, { name: '往西', start: 11.5, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const CH = [['E3', 'B3', 'E4', 'G#4'], ['C#3', 'G#3', 'C#4', 'E4'], ['A2', 'E3', 'A3', 'C#4'], ['B2', 'F#3', 'B3', 'D#4']];
  beats.forEach((at, i) => {
    if (at > duration - 1) return;
    const ch = CH[Math.floor(i / 4) % 4];
    synth.qin(bgm, { at, note: ch[i % 4], dur: 1.6, gain: 0.08, bright: 0.6, vibrato: 0.15, slide: i % 8 === 3 ? -2 : 0 });
    synth.qin(bgm, { at: at + 0.34, note: ch[(i + 2) % 4], dur: 1.2, gain: 0.05, bright: 0.6, vibrato: 0.1 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: ch[0].replace(/\d/, (d) => String(Number(d) - 1)), dur: 2.6, gain: 0.12, bright: 0.3 });
  });
  synth.qin(bgm, { at: duration - 1.2, note: 'E3', dur: 1.2, gain: 0.1, bright: 0.5 });
  synth.reverb(bgm, { mix: 0.3, size: 0.7 });
  synth.writeWav(bgm, out);
  return { grid };
}

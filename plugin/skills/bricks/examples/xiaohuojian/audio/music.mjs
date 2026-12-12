// 配乐：活泼的拨弦与低音弹跳，C 大调，120 BPM，短混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 120, meter: [4, 4], offset: 0.2, sections: [{ name: '搭', start: 0.2, end: 4 }, { name: '封顶', start: 4, end: 7.5 }, { name: '点火', start: 7.5, end: 11.5 }, { name: '升空', start: 11.5, end: duration }], hits: [{ name: '升空', at: 11.6 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const bass = ['C3', 'C3', 'G2', 'A2', 'F2', 'F2', 'G2', 'G2'], mel = ['C5', 'E5', 'G5', 'E5', 'D5', 'F5', 'A5', 'G5'];
  beats.forEach((at, i) => {
    if (at > duration - 0.8) return;
    synth.qin(bgm, { at, note: bass[Math.floor(i / 2) % 8], dur: 0.4, gain: 0.13, bright: 0.45, vibrato: 0 });
    if (i % 2 === 1) synth.qin(bgm, { at, note: mel[Math.floor(i / 2) % 8], dur: 0.35, gain: at > 11.5 ? 0.09 : 0.06, bright: 0.85, vibrato: 0 });
    if (at > 11.5 && i % 2 === 0) synth.qin(bgm, { at: at + 0.25, note: mel[(i + 3) % 8].replace('5', '6'), dur: 0.25, gain: 0.04, bright: 0.9, vibrato: 0 });
  });
  synth.reverb(bgm, { mix: 0.18, size: 0.45 });
  synth.writeWav(bgm, out);
  return { grid };
}

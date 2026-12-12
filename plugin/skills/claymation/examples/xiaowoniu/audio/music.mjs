// 配乐：俏皮的木质拨弦与低音，C 大调，96 BPM，短混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 96, meter: [4, 4], offset: 0.2, sections: [{ name: '出发', start: 0.2, end: 4 }, { name: '张望', start: 4, end: 7.5 }, { name: '花开', start: 7.5, end: 11.5 }, { name: '到了', start: 11.5, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const bass = ['C3', 'G2', 'A2', 'F2'], mel = ['E5', null, 'G5', 'E5', 'C5', null, 'D5', null, 'F5', null, 'A5', 'F5', 'D5', null, 'G5', null];
  beats.forEach((at, i) => {
    if (at > duration - 1) return;
    const bar = Math.floor(i / 4) % 4;
    if (i % 2 === 0) synth.qin(bgm, { at, note: bass[bar], dur: 0.6, gain: 0.14, bright: 0.4, vibrato: 0 });
    const m = mel[i % 16];
    if (m && i >= 4) synth.qin(bgm, { at: at + 0.05, note: m, dur: 0.45, gain: 0.07, bright: 0.6, vibrato: 0 });
  });
  synth.qin(bgm, { at: duration - 1, note: 'C5', dur: 1, gain: 0.07, bright: 0.6 });
  synth.reverb(bgm, { mix: 0.18, size: 0.5 });
  synth.writeWav(bgm, out);
  return { grid };
}

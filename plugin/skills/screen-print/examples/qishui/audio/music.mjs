// 配乐：明快的夏日拨弦，G 大调五声，116 BPM。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 116, meter: [4, 4], offset: 0.2, sections: [{ name: '太阳', start: 0.2, end: 4 }, { name: '汽水', start: 4, end: 8 }, { name: '海浪', start: 8, end: 11.5 }, { name: '黑版', start: 11.5, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['G4', 'B4', 'D5', 'E5', 'D5', 'B4', 'A4', 'B4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.2) return;
    synth.qin(bgm, { at, note: tune[i % tune.length], dur: 0.7, gain: 0.14, bright: 0.9, vibrato: 0 });
    if (i % 2 === 0) synth.qin(bgm, { at, note: i % 4 ? 'D3' : 'G2', dur: 0.9, gain: 0.13, bright: 0.5 });
  });
  synth.reverb(bgm, { mix: 0.15 });
  synth.writeWav(bgm, out);
  return { grid };
}

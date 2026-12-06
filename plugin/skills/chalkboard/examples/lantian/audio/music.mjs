// 配乐：轻快的拨弦，G 大调五声，104 BPM，课堂里的好奇心。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 104, meter: [4, 4], offset: 0.3, sections: [{ name: '提问', start: 0.3, end: 4 }, { name: '散射', start: 4, end: 11.5 }, { name: '结论', start: 11.5, end: duration }], hits: [{ name: '结论', at: 12.0 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['G4', 'B4', 'D5', 'B4', 'A4', 'G4', 'E4', 'D4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.5) return;
    if (i % 2 === 0) synth.qin(bgm, { at, note: tune[(i / 2) % tune.length], dur: 1.1, gain: 0.17, bright: 0.85, vibrato: 0.05 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: 'G3', dur: 1.6, gain: 0.14, bright: 0.5 });
  });
  synth.qin(bgm, { at: 12.0, note: 'D3', dur: 3, gain: 0.26, bright: 0.5 });
  synth.reverb(bgm, { mix: 0.18 });
  synth.writeWav(bgm, out);
  return { grid };
}

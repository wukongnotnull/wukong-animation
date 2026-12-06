// 配乐：平静的拨弦，C 大调五声，84 BPM，带一点科学的好奇。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 84, meter: [4, 4], offset: 0.2, sections: [{ name: '外观', start: 0.2, end: 4 }, { name: '切开', start: 4, end: 8 }, { name: '热流', start: 8, end: 11.5 }, { name: '结论', start: 11.5, end: duration }], hits: [{ name: '切开', at: 4.3 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['C5', 'G4', 'E4', 'G4', 'A4', 'G4', 'E4', 'D4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.5) return;
    if (i % 2 === 0) synth.qin(bgm, { at, note: tune[(i / 2) % tune.length], dur: 1.4, gain: 0.15, bright: 0.65, vibrato: 0.1 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: 'C3', dur: 2.2, gain: 0.14, bright: 0.35 });
  });
  synth.reverb(bgm, { mix: 0.22 });
  synth.writeWav(bgm, out);
  return { grid };
}

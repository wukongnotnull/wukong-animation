// 配乐：热闹的五声拨弦加梆子节拍，100 BPM；落印时一个强拍。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 100, meter: [4, 4], offset: 0.4, sections: [{ name: '墨线', start: 0.4, end: 4 }, { name: '套色', start: 4, end: 11.5 }, { name: '落款', start: 11.5, end: duration }], hits: [{ name: '落印', at: 13.2 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['G4', 'A4', 'C5', 'A4', 'G4', 'E4', 'D4', 'E4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.5) return;
    synth.knock(bgm, { at, gain: i % 4 === 0 ? 0.32 : 0.14, seed: i });
    if (i % 2 === 0) synth.qin(bgm, { at, note: tune[(i / 2) % tune.length], dur: 1.2, gain: 0.2, bright: 0.85, vibrato: 0.1 });
  });
  synth.qin(bgm, { at: 13.2, note: 'G3', dur: 3, gain: 0.32, bright: 0.5 });
  synth.reverb(bgm, { mix: 0.18 });
  synth.writeWav(bgm, out);
  return { grid };
}

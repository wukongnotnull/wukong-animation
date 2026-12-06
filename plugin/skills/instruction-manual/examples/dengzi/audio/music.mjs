// 配乐：轻松的拨弦，F 大调五声，100 BPM，像周末在家动手。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 100, meter: [4, 4], offset: 0.2, sections: [{ name: '清点', start: 0.2, end: 4 }, { name: '插入', start: 4, end: 8 }, { name: '拧紧', start: 8, end: 11.5 }, { name: '完成', start: 11.5, end: duration }], hits: [{ name: '完成', at: 13.0 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['F4', 'A4', 'C5', 'A4', 'G4', 'A4', 'F4', 'D4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.2) return;
    if (i % 2 === 0) synth.qin(bgm, { at, note: tune[(i / 2) % tune.length], dur: 1, gain: 0.15, bright: 0.8, vibrato: 0 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: 'F2', dur: 1.8, gain: 0.14, bright: 0.4 });
  });
  synth.qin(bgm, { at: 13.0, note: 'C5', dur: 2.5, gain: 0.2, bright: 0.8 });
  synth.reverb(bgm, { mix: 0.15 });
  synth.writeWav(bgm, out);
  return { grid };
}

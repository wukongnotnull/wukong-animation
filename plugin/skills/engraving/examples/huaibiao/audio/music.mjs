// 配乐：安静规整的拨弦，像八音盒，D 大调，3/4 拍，90 BPM；图注出现时落主音。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 90, meter: [3, 4], offset: 0.3, sections: [{ name: '表壳', start: 0.3, end: 4 }, { name: '表盘', start: 4, end: 9 }, { name: '机芯', start: 9, end: 13.5 }, { name: '图版', start: 13.5, end: duration }], hits: [{ name: '图注', at: 15.9 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['D4', 'F#4', 'A4', 'B4', 'A4', 'F#4', 'E4', 'G4', 'B4', 'A4', 'F#4', 'D4', 'F#4', 'A4', 'D5', 'B4', 'A4', 'F#4', 'E4', 'C#4', 'E4', 'D4', 'F#4', 'A4'];
  beats.forEach((at, i) => {
    if (at > 15.7) return;
    if (i % 3 === 0) synth.qin(bgm, { at, note: ['D3', 'B2', 'G2', 'A2'][(i / 3) % 4], dur: 2.4, gain: 0.2, bright: 0.4, pan: -0.2 });
    synth.qin(bgm, { at, note: tune[i % tune.length], dur: 1.0, gain: 0.15, bright: 0.85, vibrato: 0.05, pan: 0.2 });
  });
  synth.qin(bgm, { at: 15.9, note: 'D3', dur: 2.2, gain: 0.26, bright: 0.45 });
  synth.qin(bgm, { at: 15.9, note: 'D5', dur: 2, gain: 0.14, bright: 0.9 });
  synth.reverb(bgm, { mix: 0.2, size: 0.6 });
  synth.writeWav(bgm, out);
  return { grid };
}

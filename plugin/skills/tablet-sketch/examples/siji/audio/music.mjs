// 配乐：安静的网课铺底。干净的拨弦，A 小调转 C 大调，92 BPM，两拍一个音的短句加每小节一个低音；
// 结论写出时落一个 C 大三和弦，圈重点时再点一个高音。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = {
    bpm: 92, meter: [4, 4], offset: 0.15,
    sections: [{ name: '轨道', start: 0.15, end: 5.6 }, { name: '地轴', start: 5.6, end: 10 }, { name: '受光', start: 10, end: 15.3 }, { name: '结论', start: 15.3, end: duration }],
    hits: [{ name: '结论', at: 15.55 }, { name: '圈', at: 16.37 }],
  };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['A4', 'C5', 'E5', 'C5', 'G4', 'C5', 'D5', 'B4', 'F4', 'A4', 'C5', 'A4', 'G4', 'B4', 'D5', 'E5'];
  const roots = ['A2', 'C3', 'F2', 'G2'];
  beats.forEach((at, i) => {
    if (at > duration - 1.8 || i % 2) return;
    synth.qin(bgm, { at, note: tune[(i / 2) % tune.length], dur: 1.4, gain: 0.13, bright: 0.85, vibrato: 0, pan: (i / 2) % 2 ? 0.3 : -0.3 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: roots[(i / 4) % roots.length], dur: 2.6, gain: 0.14, bright: 0.4, vibrato: 0 });
  });
  for (const [note, gain] of [['C3', 0.2], ['E4', 0.13], ['G4', 0.12], ['C5', 0.12]]) synth.qin(bgm, { at: 15.55, note, dur: 3, gain, bright: 0.7, vibrato: 0.05 });
  synth.qin(bgm, { at: 16.37, note: 'G5', dur: 1.8, gain: 0.08, bright: 0.9, vibrato: 0 });
  synth.qin(bgm, { at: 17.8, note: 'C3', dur: 1.5, gain: 0.16, bright: 0.45 });
  synth.reverb(bgm, { mix: 0.18, size: 0.65 });
  synth.writeWav(bgm, out);
  return { grid };
}

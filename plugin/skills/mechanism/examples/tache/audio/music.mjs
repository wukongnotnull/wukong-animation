// 配乐：有推进感的拨弦，G 大调五声，104 BPM。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 104, meter: [4, 4], offset: 0.2, sections: [{ name: '线稿', start: 0.2, end: 4 }, { name: '动力', start: 4, end: 8 }, { name: '传动', start: 8, end: 11.5 }, { name: '输出', start: 11.5, end: duration }], hits: [{ name: '踩下', at: 4.4 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['G4', 'B4', 'D5', 'B4', 'E5', 'D5', 'B4', 'A4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.2) return;
    synth.qin(bgm, { at, note: tune[i % tune.length], dur: 0.8, gain: at > 4.4 ? 0.15 : 0.1, bright: 0.85, vibrato: 0 });
    if (i % 2 === 0 && at > 4.4) synth.qin(bgm, { at, note: 'G2', dur: 1.2, gain: 0.14, bright: 0.4 });
  });
  synth.reverb(bgm, { mix: 0.15 });
  synth.writeWav(bgm, out);
  return { grid };
}

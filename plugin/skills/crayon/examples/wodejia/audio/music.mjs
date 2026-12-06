// 配乐：童谣式的拨弦，C 大调五声，112 BPM，蹦蹦跳跳。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 112, meter: [4, 4], offset: 0.3, sections: [{ name: '太阳', start: 0.3, end: 4 }, { name: '房子', start: 4, end: 8 }, { name: '家人', start: 8, end: 11.5 }, { name: '彩虹', start: 11.5, end: duration }], hits: [{ name: '标题', at: 13.1 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['C5', 'C5', 'G4', 'A4', 'G4', 'E4', 'D4', 'E4', 'G4', 'G4', 'A4', 'C5', 'D5', 'C5', 'A4', 'G4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.2) return;
    synth.qin(bgm, { at, note: tune[i % tune.length], dur: 0.9, gain: 0.15, bright: 0.95, vibrato: 0 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: i % 8 ? 'G3' : 'C3', dur: 1.4, gain: 0.14, bright: 0.6 });
  });
  synth.reverb(bgm, { mix: 0.15 });
  synth.writeWav(bgm, out);
  return { grid };
}

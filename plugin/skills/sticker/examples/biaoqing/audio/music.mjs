// 配乐：魔性的短促拨弦，C 大调，132 BPM，切分节奏。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 132, meter: [4, 4], offset: 0.15, sections: [{ name: '弹出', start: 0.15, end: 3.5 }, { name: '收到', start: 3.5, end: 7.5 }, { name: '哈哈', start: 7.5, end: 11 }, { name: '明天见', start: 11, end: duration }], hits: [{ name: '明天见', at: 13.0 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['C5', 'E5', 'G5', 'E5', 'A5', 'G5', 'E5', 'D5', 'C5', 'D5', 'E5', 'G5', 'F5', 'D5', 'B4', 'G4'];
  beats.forEach((at, i) => {
    if (at > duration - 1) return;
    synth.qin(bgm, { at, note: i % 2 ? 'G3' : 'C3', dur: 0.25, gain: 0.14, bright: 0.6 });
    synth.qin(bgm, { at: at + (i % 4 === 1 ? 0.114 : 0), note: tune[i % tune.length], dur: 0.22, gain: 0.12, bright: 1 });
  });
  ['C5', 'E5', 'G5', 'C6'].forEach((n, k) => synth.qin(bgm, { at: 13.0 + k * 0.05, note: n, dur: 1.4, gain: 0.12, bright: 1 }));
  synth.writeWav(bgm, out);
  return { grid };
}

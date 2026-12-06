// 配乐：俏皮的拨弦，C 大调，112 BPM；起跳处一串上行。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 112, meter: [4, 4], offset: 0.2, sections: [{ name: '走来', start: 0.2, end: 4 }, { name: '想办法', start: 4, end: 8 }, { name: '跳', start: 8, end: 11.5 }, { name: '欢呼', start: 11.5, end: duration }], hits: [{ name: '起跳', at: 8.8 }, { name: '落地', at: 10.0 }] };
  const { beats } = synth.grid({ ...grid, duration });
  beats.forEach((at, i) => {
    if (at > duration - 1 || (at > 8.7 && at < 10.0)) return;
    if (i % 2 === 0) synth.qin(bgm, { at, note: ['C5', 'E5', 'G5', 'E5'][(i / 2) % 4], dur: 0.4, gain: 0.12, bright: 0.9 });
    else synth.qin(bgm, { at, note: 'G3', dur: 0.3, gain: 0.1, bright: 0.5 });
  });
  ['C5', 'E5', 'G5', 'C6', 'E6'].forEach((n, k) => synth.qin(bgm, { at: 8.8 + k * 0.2, note: n, dur: 0.5, gain: 0.13, bright: 1 }));
  synth.writeWav(bgm, out);
  return { grid };
}

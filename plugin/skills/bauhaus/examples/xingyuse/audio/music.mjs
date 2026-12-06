// 配乐：明快的木琴式拨弦，D 大调，104 BPM；落下时每个形一个音。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 104, meter: [4, 4], offset: 0.2, sections: [{ name: '落下', start: 0.2, end: 4 }, { name: '游戏', start: 4, end: 8 }, { name: '组合', start: 8, end: 11.5 }, { name: '标题', start: 11.5, end: duration }], hits: [{ name: '落定', at: 2.6 }] };
  const { beats } = synth.grid({ ...grid, duration });
  ['D5', 'F#5', 'A5', 'D4', 'A4', 'F#4'].forEach((n, k) => synth.qin(bgm, { at: 1.6 + k * 0.25, note: n, dur: 0.6, gain: 0.15, bright: 0.95 }));
  beats.forEach((at, i) => {
    if (at < 3.4 || at > duration - 1.2) return;
    if (i % 2 === 0) synth.qin(bgm, { at, note: ['D5', 'A4', 'B4', 'F#4'][(i / 2) % 4], dur: 0.6, gain: 0.12, bright: 0.85 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: 'D3', dur: 1.2, gain: 0.13, bright: 0.4 });
  });
  synth.reverb(bgm, { mix: 0.15 });
  synth.writeWav(bgm, out);
  return { grid };
}

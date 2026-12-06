// 配乐：舒缓的拨弦脉冲，A 小调，84 BPM，每拍一记低音与画面节拍条同步。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 84, meter: [4, 4], offset: 0.3, sections: [{ name: '慢一点', start: 0.3, end: 3.5 }, { name: '再慢一点', start: 3.5, end: 7.5 }, { name: '才能', start: 7.5, end: 11 }, { name: '看见', start: 11, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  beats.forEach((at, i) => {
    if (at > duration - 1.5) return;
    synth.qin(bgm, { at, note: i % 4 === 0 ? 'A2' : 'E3', dur: 0.8, gain: 0.14, bright: 0.45 });
    if (i % 2 === 1) synth.qin(bgm, { at, note: ['C5', 'E5', 'D5', 'B4'][(i >> 1) % 4], dur: 1.2, gain: 0.1, bright: 0.7, vibrato: 0.2 });
  });
  synth.qin(bgm, { at: 11.4, note: 'A5', dur: 3, gain: 0.13, bright: 0.8 });
  synth.reverb(bgm, { mix: 0.3 });
  synth.writeWav(bgm, out);
  return { grid };
}

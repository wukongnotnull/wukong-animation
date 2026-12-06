// 配乐：慵懒的公路民谣式拨弦，D 大调，84 BPM，带一点滑音颤音。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 84, meter: [4, 4], offset: 0.2, sections: [{ name: '荒原', start: 0.2, end: 4 }, { name: '上路', start: 4, end: 8 }, { name: '车尾', start: 8, end: 11.5 }, { name: '远去', start: 11.5, end: duration }], hits: [{ name: '片名', at: 1.2 }] };
  const { bars } = synth.grid({ ...grid, duration });
  const chords = [['D3', 'A3', 'F#4'], ['G2', 'D3', 'B3'], ['A2', 'E3', 'C#4'], ['D3', 'A3', 'F#4']];
  bars.forEach((at, i) => {
    if (at > duration - 2) return;
    chords[i % 4].forEach((n, k) => synth.qin(bgm, { at: at + k * 0.18, note: n, dur: 2.6, gain: 0.17, bright: 0.5, vibrato: 0.35 }));
    synth.qin(bgm, { at: at + 1.4, note: ['A4', 'B4', 'C#5', 'A4'][i % 4], dur: 1.4, gain: 0.12, bright: 0.6, vibrato: 0.4 });
  });
  synth.reverb(bgm, { mix: 0.3, size: 0.8 });
  synth.writeWav(bgm, out);
  return { grid };
}

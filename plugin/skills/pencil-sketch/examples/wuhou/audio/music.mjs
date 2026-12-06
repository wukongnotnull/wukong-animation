// 配乐：安静的拨弦，C 大调五声，80 BPM，稀疏的三音短句，像午后的钟摆。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 80, meter: [4, 4], offset: 0.4, sections: [{ name: '起稿', start: 0.4, end: 4 }, { name: '明暗', start: 4, end: 11.5 }, { name: '落款', start: 11.5, end: duration }], hits: [{ name: '落款', at: 12.0 }] };
  const { bars } = synth.grid({ ...grid, duration });
  const phrases = [['C4', 'E4', 'G4'], ['A3', 'C4', 'E4'], ['F3', 'A3', 'C4'], ['G3', 'B3', 'D4']];
  bars.forEach((at, i) => {
    if (at > duration - 2) return;
    phrases[i % phrases.length].forEach((note, k) => synth.qin(bgm, { at: at + k * 0.75, note, dur: 2.4, gain: 0.2, bright: 0.35, vibrato: 0.05 }));
  });
  synth.qin(bgm, { at: 12.0, note: 'C3', dur: 4, gain: 0.25, bright: 0.3 });
  synth.reverb(bgm, { mix: 0.3 });
  synth.writeWav(bgm, out);
  return { grid };
}

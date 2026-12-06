// 配乐：温暖饱满的拨弦和弦，D 大调五声，84 BPM，秋日的明亮与厚重。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 84, meter: [4, 4], offset: 0.3, sections: [{ name: '天空', start: 0.3, end: 4 }, { name: '树冠', start: 4, end: 8 }, { name: '小路', start: 8, end: 11.5 }, { name: '夕阳', start: 11.5, end: duration }], hits: [{ name: '夕阳', at: 11.7 }] };
  const { bars } = synth.grid({ ...grid, duration });
  const chords = [['D3', 'A3', 'F#4'], ['B2', 'F#3', 'D4'], ['G2', 'D3', 'B3'], ['A2', 'E3', 'C#4']];
  bars.forEach((at, i) => {
    if (at > duration - 2) return;
    chords[i % chords.length].forEach((note, k) => synth.qin(bgm, { at: at + k * 0.08, note, dur: 3, gain: 0.2, bright: 0.45, vibrato: 0.15 }));
    synth.qin(bgm, { at: at + 1.4, note: chords[i % chords.length][2].replace('3', '4').replace('4', '5'), dur: 1.5, gain: 0.12, bright: 0.7 });
  });
  synth.qin(bgm, { at: 11.7, note: 'D5', dur: 3, gain: 0.2, bright: 0.7 });
  synth.reverb(bgm, { mix: 0.28 });
  synth.writeWav(bgm, out);
  return { grid };
}

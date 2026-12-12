// 配乐：温暖的拨弦与长音，D 大调，76 BPM，长混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 76, meter: [4, 4], offset: 0.3, sections: [{ name: '黎明', start: 0.3, end: 4 }, { name: '低飞', start: 4, end: 8 }, { name: '湖边', start: 8, end: 11.5 }, { name: '山谷', start: 11.5, end: duration }], hits: [] };
  const { beats, bars } = synth.grid({ ...grid, duration });
  const CH = [['D3', 'A3', 'F#4', 'A4'], ['B2', 'F#3', 'D4', 'F#4'], ['G2', 'D3', 'B3', 'D4'], ['A2', 'E3', 'C#4', 'E4']];
  bars.forEach((at, i) => {
    if (at > duration - 1) return;
    const ch = CH[i % 4];
    synth.qin(bgm, { at, note: ch[0], dur: 3.6, gain: 0.15, bright: 0.35, vibrato: 0.2 });
    ch.slice(1).forEach((n, k) => synth.qin(bgm, { at: at + k * 0.26, note: n, dur: 2.8, gain: 0.06, bright: 0.5, pan: (k - 1) * 0.3 }));
  });
  const mel = ['F#5', 'E5', 'D5', 'A4', 'B4', 'D5', 'E5', 'A5'];
  beats.forEach((at, i) => { if (i >= 8 && i % 2 === 0 && at < duration - 1.5) synth.qin(bgm, { at, note: mel[(i / 2) % mel.length], dur: 1.6, gain: 0.05, bright: 0.6 }); });
  synth.reverb(bgm, { mix: 0.45, size: 0.9 });
  synth.writeWav(bgm, out);
  return { grid };
}

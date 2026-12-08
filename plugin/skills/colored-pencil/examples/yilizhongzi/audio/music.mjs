// 配乐：温暖的拨弦，F 大调五声，84 BPM，每小节一个上行的三音短句，像一点点往上长。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 84, meter: [4, 4], offset: 0.3, sections: [{ name: '种子', start: 0.3, end: 4 }, { name: '生根', start: 4, end: 7.2 }, { name: '出芽', start: 7.2, end: 10.5 }, { name: '长叶', start: 10.5, end: duration }], hits: [{ name: '题目', at: 13.2 }] };
  const { bars } = synth.grid({ ...grid, duration });
  const phrases = [['F3', 'A3', 'C4'], ['D3', 'F3', 'A3'], ['G3', 'C4', 'D4'], ['A3', 'C4', 'F4'], ['C4', 'F4', 'A4']];
  bars.forEach((at, i) => {
    if (at > duration - 2.2) return;
    phrases[i % phrases.length].forEach((note, k) => synth.qin(bgm, { at: at + k * 0.714, note, dur: 2.2, gain: 0.19, bright: 0.45, vibrato: 0.05, pan: k * 0.2 - 0.2 }));
    synth.qin(bgm, { at, note: ['F2', 'D2', 'C2', 'F2', 'A2'][i % 5], dur: 2.6, gain: 0.12, bright: 0.3, vibrato: 0 });
  });
  synth.qin(bgm, { at: 13.2, note: 'F3', dur: 1.8, gain: 0.24, bright: 0.4 });
  synth.qin(bgm, { at: 13.2, note: 'C5', dur: 1.8, gain: 0.12, bright: 0.6, vibrato: 0.1 });
  synth.reverb(bgm, { mix: 0.26, size: 0.8 });
  synth.writeWav(bgm, out);
  return { grid };
}

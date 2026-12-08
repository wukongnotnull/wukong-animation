// 配乐：紧张的低音脉冲，D 小调，126 BPM；入网后转成明亮的大调收尾。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 126, meter: [4, 4], offset: 0.2, sections: [{ name: '球场', start: 0.2, end: 3.5 }, { name: '眼神', start: 3.5, end: 7.5 }, { name: '出手', start: 7.5, end: 11 }, { name: '入网', start: 11, end: duration }], hits: [{ name: '出手', at: 9.3 }, { name: '入网', at: 12.9 }] };
  const { beats } = synth.grid({ ...grid, duration });
  beats.forEach((at, i) => {
    if (at >= 12.9 || at > duration - 1) return;
    synth.qin(bgm, { at, note: i % 4 === 3 ? 'A2' : 'D2', dur: 0.3, gain: 0.16, bright: 0.5 });
    synth.qin(bgm, { at: at + 0.238, note: 'D3', dur: 0.15, gain: 0.07, bright: 0.6 });
    if (at > 3.5 && i % 2 === 0) synth.qin(bgm, { at, note: ['F4', 'E4', 'D4', 'A4'][(i / 2) % 4], dur: 0.5, gain: 0.09, bright: 0.8 });
  });
  ['D4', 'F#4', 'A4', 'D5'].forEach((n, k) => synth.qin(bgm, { at: 12.9 + k * 0.06, note: n, dur: 2, gain: 0.14, bright: 0.9 }));
  ['A4', 'D5', 'F#5'].forEach((n, k) => synth.qin(bgm, { at: 13.6 + k * 0.18, note: n, dur: 1.2, gain: 0.11, bright: 1 }));
  synth.writeWav(bgm, out);
  return { grid };
}

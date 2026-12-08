// 配乐：低沉缓慢的长音，D 小调，72 BPM，金属般的泛音。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 72, meter: [4, 4], offset: 0.3, sections: [{ name: '冒出', start: 0.3, end: 3.5 }, { name: '相融', start: 3.5, end: 7.5 }, { name: '汇聚', start: 7.5, end: 11 }, { name: '成字', start: 11, end: duration }], hits: [{ name: '相融', at: 5.4 }] };
  const { beats, bars } = synth.grid({ ...grid, duration });
  bars.forEach((at, i) => { if (at < duration - 2) synth.qin(bgm, { at, note: ['D2', 'A#1', 'F2', 'C2'][i % 4], dur: 3.4, gain: 0.2, bright: 0.3 }); });
  beats.forEach((at, i) => { if (at < duration - 2 && i % 2 === 1) synth.qin(bgm, { at, note: ['A4', 'F4', 'D5', 'C5', 'A4', 'E5'][(i >> 1) % 6], dur: 2.2, gain: 0.08, bright: 0.95, vibrato: 0.2 }); });
  ['D4', 'A4', 'D5', 'F5'].forEach((n, k) => synth.qin(bgm, { at: 12.8 + k * 0.1, note: n, dur: 2.2, gain: 0.1, bright: 0.9 }));
  synth.reverb(bgm, { mix: 0.45, size: 0.95 });
  synth.writeWav(bgm, out);
  return { grid };
}

// 配乐：冷静的低音脉冲与高音提示，D 小调，96 BPM，中等混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 96, meter: [4, 4], offset: 0.2, sections: [{ name: '地球', start: 0.2, end: 4 }, { name: '过境', start: 4, end: 8 }, { name: '锁定', start: 8, end: 11.5 }, { name: '片名', start: 11.5, end: duration }], hits: [{ name: '锁定', at: 9.6 }] };
  const { beats, bars } = synth.grid({ ...grid, duration });
  const roots = ['D2', 'D2', 'A#1', 'C2'];
  beats.forEach((at, i) => { if (at < duration - 1) synth.qin(bgm, { at, note: roots[Math.floor(i / 4) % 4], dur: 0.5, gain: i % 2 ? 0.08 : 0.13, bright: 0.25, vibrato: 0 }); });
  bars.forEach((at, i) => { if (at < duration - 2 && i > 0) synth.qin(bgm, { at: at + 0.3, note: ['A4', 'F4', 'D5', 'C5'][i % 4], dur: 2.5, gain: 0.035, bright: 0.5, vibrato: 0.3 }); });
  synth.reverb(bgm, { mix: 0.3, size: 0.7 });
  synth.writeWav(bgm, out);
  return { grid };
}

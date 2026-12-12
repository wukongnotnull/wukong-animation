// 配乐：安静的钢片琴式拨弦与长音，C 大调，80 BPM，中等混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 80, meter: [4, 4], offset: 0.2, sections: [{ name: '一个圆', start: 0.2, end: 3.5 }, { name: '切开', start: 3.5, end: 8 }, { name: '像长方形', start: 8, end: 11.5 }, { name: '公式', start: 11.5, end: duration }], hits: [{ name: '框住', at: 13.1 }] };
  const { beats, bars } = synth.grid({ ...grid, duration });
  const CH = [['C3', 'E4', 'G4', 'C5'], ['A2', 'E4', 'A4', 'C5'], ['F2', 'F4', 'A4', 'C5'], ['G2', 'D4', 'G4', 'B4']];
  bars.forEach((at, i) => { if (at < duration - 1) synth.qin(bgm, { at, note: CH[i % 4][0], dur: 3, gain: 0.12, bright: 0.3, vibrato: 0.1 }); });
  beats.forEach((at, i) => { if (at < duration - 1) synth.qin(bgm, { at, note: CH[Math.floor(i / 4) % 4][1 + ((i * 2) % 3)], dur: 1.4, gain: 0.05, bright: 0.8, vibrato: 0 }); });
  synth.reverb(bgm, { mix: 0.35, size: 0.75 });
  synth.writeWav(bgm, out);
  return { grid };
}

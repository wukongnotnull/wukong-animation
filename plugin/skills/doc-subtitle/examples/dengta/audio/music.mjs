// 配乐：稀疏的钢琴式拨弦与长音，D 小调，64 BPM，长混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 64, meter: [4, 4], offset: 0.3, sections: [{ name: '章节', start: 0.3, end: 3.5 }, { name: '灯塔', start: 3.5, end: 7.5 }, { name: '守望人', start: 7.5, end: 11.5 }, { name: '灯亮了', start: 11.5, end: duration }], hits: [] };
  const { beats, bars } = synth.grid({ ...grid, duration });
  const roots = ['D2', 'A#1', 'F2', 'C2'], mel = ['A4', null, 'F4', null, 'E4', null, 'D4', null, 'F4', 'G4', 'A4', null, 'C5', null, 'A4', null];
  bars.forEach((at, i) => { if (at < duration - 1) synth.qin(bgm, { at, note: roots[i % 4], dur: 3.8, gain: 0.12, bright: 0.3, vibrato: 0.1 }); });
  beats.forEach((at, i) => { if (mel[i % 16] && at < duration - 1.5) synth.qin(bgm, { at, note: mel[i % 16], dur: 2.2, gain: 0.05, bright: 0.5, vibrato: 0.2 }); });
  synth.reverb(bgm, { mix: 0.45, size: 0.9 });
  synth.writeWav(bgm, out);
  return { grid };
}

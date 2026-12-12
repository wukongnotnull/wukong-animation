// 配乐：克制的钢琴式拨弦与长音，A 小调，70 BPM，长混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 70, meter: [4, 4], offset: 0.3, sections: [{ name: '场地', start: 0.3, end: 4 }, { name: '体块', start: 4, end: 8 }, { name: '入口', start: 8, end: 11.5 }, { name: '一天', start: 11.5, end: duration }], hits: [] };
  const { beats, bars } = synth.grid({ ...grid, duration });
  const CH = [['A2', 'E3', 'C4', 'E4'], ['F2', 'C3', 'A3', 'C4'], ['C3', 'G3', 'E4', 'G4'], ['G2', 'D3', 'B3', 'D4']];
  bars.forEach((at, i) => { if (at > duration - 1) return; const ch = CH[i % 4]; synth.qin(bgm, { at, note: ch[0], dur: 4, gain: 0.12, bright: 0.3, vibrato: 0.05 }); ch.slice(1).forEach((n, k) => synth.qin(bgm, { at: at + 0.02 * k, note: n, dur: 3.4, gain: 0.04, bright: 0.45, vibrato: 0 })); });
  const mel = ['E5', null, 'C5', null, 'B4', null, 'A4', null, 'C5', null, 'E5', 'G5', 'E5', null, 'D5', null];
  beats.forEach((at, i) => { if (i >= 8 && mel[i % 16] && at < duration - 1.5) synth.qin(bgm, { at, note: mel[i % 16], dur: 1.6, gain: 0.05, bright: 0.55, vibrato: 0 }); });
  synth.reverb(bgm, { mix: 0.45, size: 0.9 });
  synth.writeWav(bgm, out);
  return { grid };
}

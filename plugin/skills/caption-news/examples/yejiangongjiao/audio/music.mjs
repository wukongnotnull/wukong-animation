// 配乐：夜里轻而稳的拨弦脉冲，D 大调五声，96 BPM；低音每小节一记，高音隔拍点一下。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 96, meter: [4, 4], offset: 0.25, sections: [{ name: '没有车', start: 0.25, end: 4 }, { name: '进站', start: 4, end: 8 }, { name: '三条线', start: 8, end: 11.5 }, { name: '回家', start: 11.5, end: duration }], hits: [{ name: '进站', at: 6.3 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['D4', 'A4', 'F#4', 'A4', 'E4', 'B4', 'F#4', 'A4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.2) return;
    synth.qin(bgm, { at, note: tune[i % 8], dur: 0.5, gain: 0.1, bright: 0.75, vibrato: 0, pan: i % 2 ? 0.25 : -0.25 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: (i >> 2) % 2 ? 'B2' : 'D2', dur: 2.2, gain: 0.16, bright: 0.35 });
    if (i >= 16 && i % 2 === 1) synth.qin(bgm, { at: at + 0.3125, note: ['A5', 'F#5', 'B5', 'A5'][(i >> 1) % 4], dur: 0.6, gain: 0.06, bright: 0.9, vibrato: 0 });
  });
  synth.qin(bgm, { at: duration - 1.2, note: 'D3', dur: 1.2, gain: 0.16, bright: 0.4 });
  synth.qin(bgm, { at: duration - 1.2, note: 'A4', dur: 1.2, gain: 0.1, bright: 0.7 });
  synth.reverb(bgm, { mix: 0.22, size: 0.7 });
  synth.writeWav(bgm, out);
  return { grid };
}

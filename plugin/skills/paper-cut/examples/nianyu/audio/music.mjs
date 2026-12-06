// 配乐：喜庆的五声小调，拨弦为主，90 BPM；福字剪出时一个低音落拍。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 90, meter: [4, 4], offset: 0.4, sections: [{ name: '团花', start: 0.4, end: 4 }, { name: '剪鱼', start: 4, end: 8 }, { name: '双鱼', start: 8, end: 11.5 }, { name: '福', start: 11.5, end: duration }], hits: [{ name: '福', at: 12.0 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const melody = ['C4', 'D4', 'E4', 'G4', 'A4', 'G4', 'E4', 'D4'];
  beats.forEach((at, i) => {
    if (at > duration - 2) return;
    if (i % 2 === 0) synth.qin(bgm, { at, note: melody[(i / 2) % melody.length], dur: 1.6, gain: 0.22, bright: 0.8, vibrato: 0.2, pan: i % 4 ? 0.25 : -0.25 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: 'C3', dur: 2.4, gain: 0.18, bright: 0.3 });
  });
  synth.qin(bgm, { at: 12.0, note: 'G2', dur: 4, gain: 0.35, bright: 0.4 });
  synth.reverb(bgm, { mix: 0.22 });
  synth.writeWav(bgm, out);
  return { grid };
}

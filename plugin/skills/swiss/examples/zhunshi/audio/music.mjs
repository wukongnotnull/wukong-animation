// 配乐：精确的钟摆式拨弦，C 大调，120 BPM，每拍一音。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 120, meter: [4, 4], offset: 0.1, sections: [{ name: '标题', start: 0.1, end: 4 }, { name: '数字', start: 4, end: 8 }, { name: '说明', start: 8, end: 11.5 }, { name: '时钟', start: 11.5, end: duration }], hits: [{ name: '翻牌', at: 4.4 }] };
  const { beats } = synth.grid({ ...grid, duration });
  beats.forEach((at, i) => {
    if (at > duration - 1) return;
    synth.qin(bgm, { at, note: ['C5', 'G4', 'E5', 'G4'][i % 4], dur: 0.35, gain: 0.11, bright: 0.85, vibrato: 0 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: 'C3', dur: 1.2, gain: 0.12, bright: 0.4 });
  });
  synth.reverb(bgm, { mix: 0.12 });
  synth.writeWav(bgm, out);
  return { grid };
}

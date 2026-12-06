// 配乐：温暖的村庄小调，F 大调，96 BPM，长线条旋律加分解和弦。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 96, meter: [3, 4], offset: 0.2, sections: [{ name: '村庄', start: 0.2, end: 3.5 }, { name: '走路', start: 3.5, end: 7.5 }, { name: '对话', start: 7.5, end: 11.5 }, { name: '宝箱', start: 11.5, end: duration }], hits: [{ name: '开箱', at: 12.4 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const mel = ['A4', 'C5', 'F5', 'E5', 'D5', 'C5', 'A#4', 'C5', 'D5', 'C5', 'A4', 'G4'];
  beats.forEach((at, i) => {
    if (at > 12.3) return;
    synth.qin(bgm, { at, note: ['F3', 'A3', 'C4'][i % 3], dur: 0.6, gain: 0.1, bright: 0.7 });
    if (i % 3 === 0) synth.qin(bgm, { at, note: mel[(i / 3) % mel.length], dur: 1.6, gain: 0.14, bright: 0.85, vibrato: 0.2 });
  });
  ['C5', 'F5', 'A5', 'C6'].forEach((n, k) => synth.qin(bgm, { at: 12.5 + k * 0.15, note: n, dur: 1.2, gain: 0.14, bright: 0.95 }));
  synth.reverb(bgm, { mix: 0.2 });
  synth.writeWav(bgm, out);
  return { grid };
}

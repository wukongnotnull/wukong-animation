// 配乐：手风琴感觉的温暖拨弦，G 大调，三拍子，100 BPM。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 100, meter: [3, 4], offset: 0.2, sections: [{ name: '布景', start: 0.2, end: 3.5 }, { name: '走路', start: 3.5, end: 7.5 }, { name: '投信', start: 7.5, end: 11.5 }, { name: '挥手', start: 11.5, end: duration }], hits: [{ name: '投信', at: 9.6 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const mel = ['D5', 'B4', 'G4', 'A4', 'B4', 'D5', 'E5', 'D5', 'B4', 'A4', 'G4', 'B4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.2) return;
    synth.qin(bgm, { at, note: i % 3 === 0 ? 'G3' : 'D4', dur: 0.5, gain: i % 3 === 0 ? 0.14 : 0.08, bright: 0.5 });
    if (i % 3 === 0) synth.qin(bgm, { at, note: mel[(i / 3) % mel.length], dur: 1.5, gain: 0.13, bright: 0.75, vibrato: 0.25 });
  });
  synth.reverb(bgm, { mix: 0.2 });
  synth.writeWav(bgm, out);
  return { grid };
}

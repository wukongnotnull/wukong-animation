// 配乐：古琴式的五声拨弦，D 宫，66 BPM，疏朗从容。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 66, meter: [4, 4], offset: 0.3, sections: [{ name: '第一页', start: 0.3, end: 3.5 }, { name: '第二页', start: 3.5, end: 7.5 }, { name: '第三页', start: 7.5, end: 11 }, { name: '第四页', start: 11, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const mel = ['D4', 'E4', 'A4', 'F#4', 'B4', 'A4', 'F#4', 'E4', 'D4', 'A3', 'B3', 'D4', 'E4', 'F#4', 'A4', 'D5'];
  beats.forEach((at, i) => {
    if (at > duration - 2) return;
    synth.qin(bgm, { at, note: mel[i % mel.length], dur: 1.8, gain: 0.16, bright: 0.5, vibrato: 0.3 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: 'D2', dur: 3, gain: 0.14, bright: 0.3 });
  });
  synth.qin(bgm, { at: 13.2, note: 'D5', dur: 2.5, gain: 0.13, bright: 0.6, vibrato: 0.4 });
  synth.reverb(bgm, { mix: 0.3, size: 0.8 });
  synth.writeWav(bgm, out);
  return { grid };
}

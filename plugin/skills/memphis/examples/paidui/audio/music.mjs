// 配乐：俏皮的弹跳拨弦，E 大调，124 BPM，切分节奏。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 124, meter: [4, 4], offset: 0.2, sections: [{ name: '弹出', start: 0.2, end: 3.5 }, { name: '变形', start: 3.5, end: 7.5 }, { name: '标题', start: 7.5, end: 11.5 }, { name: '跳动', start: 11.5, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['E5', 'G#5', 'B5', 'G#5', 'C#6', 'B5', 'G#5', 'F#5'];
  beats.forEach((at, i) => {
    if (at > duration - 1) return;
    synth.qin(bgm, { at: at + (i % 2 ? 0.12 : 0), note: tune[i % tune.length], dur: 0.3, gain: 0.12, bright: 0.95 });
    if (i % 2 === 0) synth.qin(bgm, { at, note: i % 4 ? 'B2' : 'E3', dur: 0.4, gain: 0.13, bright: 0.6 });
    if (at > 11.5) synth.knock(bgm, { at, gain: 0.12, seed: i });
  });
  synth.writeWav(bgm, out);
  return { grid };
}

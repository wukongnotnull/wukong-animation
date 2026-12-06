// 配乐：轻松的独立风拨弦，E 大调五声，100 BPM。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 100, meter: [4, 4], offset: 0.2, sections: [{ name: '粉', start: 0.2, end: 4 }, { name: '蓝', start: 4, end: 8 }, { name: '黄', start: 8, end: 11.5 }, { name: '成页', start: 11.5, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['E4', 'G#4', 'B4', 'C#5', 'B4', 'G#4', 'F#4', 'G#4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.2) return;
    if (i % 2 === 0) synth.qin(bgm, { at, note: tune[(i / 2) % tune.length], dur: 1.1, gain: 0.15, bright: 0.75, vibrato: 0.1 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: 'E3', dur: 1.8, gain: 0.13, bright: 0.4 });
  });
  synth.reverb(bgm, { mix: 0.2 });
  synth.writeWav(bgm, out);
  return { grid };
}

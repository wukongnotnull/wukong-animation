// 配乐：八音盒般的高亮拨弦，C 大调，116 BPM，轻快可爱。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 116, meter: [4, 4], offset: 0.1, sections: [{ name: '早安', start: 0.1, end: 3.5 }, { name: '吐司', start: 3.5, end: 7.5 }, { name: '好吃', start: 7.5, end: 11 }, { name: '加油', start: 11, end: duration }], hits: [{ name: '咬', at: 8.3 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['E5', 'G5', 'C6', 'G5', 'A5', 'C6', 'E6', 'C6', 'D6', 'B5', 'G5', 'B5', 'C6', 'G5', 'E5', 'G5'];
  beats.forEach((at, i) => {
    if (at > duration - 1) return;
    synth.qin(bgm, { at, note: tune[i % tune.length], dur: 0.5, gain: 0.12, bright: 1 });
    if (i % 2 === 0) synth.qin(bgm, { at, note: i % 4 ? 'G3' : 'C3', dur: 0.8, gain: 0.1, bright: 0.5 });
  });
  synth.reverb(bgm, { mix: 0.2 });
  synth.writeWav(bgm, out);
  return { grid };
}

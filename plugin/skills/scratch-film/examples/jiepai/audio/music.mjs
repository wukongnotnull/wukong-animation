// 配乐：鼓点驱动的拨弦，A 小调五声，120 BPM；3.5 秒起每拍一记重音，与画面的跳动对齐。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 120, meter: [4, 4], offset: 3.5, sections: [{ name: '片名', start: 0, end: 3.5 }, { name: '圆', start: 3.5, end: 7.5 }, { name: '波浪', start: 7.5, end: 11.5 }, { name: '星芒', start: 11.5, end: duration }], hits: [{ name: '星芒', at: 11.5 }] };
  const { beats } = synth.grid({ ...grid, duration });
  synth.qin(bgm, { at: 0.4, note: 'A3', dur: 3, gain: 0.15, bright: 0.5 });
  const tune = ['A4', 'C5', 'E5', 'G5', 'E5', 'D5', 'C5', 'E5'];
  beats.forEach((at, i) => {
    if (at > duration - 1.0) return;
    synth.knock(bgm, { at, gain: 0.3, seed: i });
    synth.qin(bgm, { at: at + 0.25, note: tune[i % tune.length], dur: 0.4, gain: 0.12, bright: 0.9, vibrato: 0 });
  });
  synth.reverb(bgm, { mix: 0.15 });
  synth.writeWav(bgm, out);
  return { grid };
}

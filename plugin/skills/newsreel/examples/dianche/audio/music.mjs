// 配乐：进行曲式的拨弦，F 大调，112 BPM，号角般的上行。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 112, meter: [4, 4], offset: 0.2, sections: [{ name: '片头', start: 0.2, end: 3.5 }, { name: '头条', start: 3.5, end: 7.5 }, { name: '电车', start: 7.5, end: 11.5 }, { name: '欢呼', start: 11.5, end: duration }], hits: [{ name: '头条', at: 5.6 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['F4', 'A4', 'C5', 'F5', 'E5', 'C5', 'D5', 'A4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.2) return;
    synth.qin(bgm, { at, note: tune[i % tune.length], dur: 0.7, gain: 0.15, bright: 0.9, vibrato: 0 });
    if (i % 2 === 0) synth.qin(bgm, { at, note: i % 4 ? 'C3' : 'F2', dur: 0.8, gain: 0.14, bright: 0.5 });
  });
  synth.reverb(bgm, { mix: 0.15 });
  synth.writeWav(bgm, out);
  return { grid };
}

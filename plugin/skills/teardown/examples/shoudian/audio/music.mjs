// 配乐：干净利落的拨弦，A 小调五声，96 BPM，有一点机械感。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 96, meter: [4, 4], offset: 0.2, sections: [{ name: '整机', start: 0.2, end: 4 }, { name: '拆开', start: 4, end: 8 }, { name: '灯头', start: 8, end: 11.5 }, { name: '清单', start: 11.5, end: duration }], hits: [{ name: '拆开', at: 4.3 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const pat = ['A4', 'E4', 'C5', 'E4', 'G4', 'E4', 'D5', 'C5'];
  beats.forEach((at, i) => {
    if (at > duration - 1.2) return;
    synth.qin(bgm, { at, note: pat[i % pat.length], dur: 0.7, gain: 0.13, bright: 0.85, vibrato: 0 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: 'A2', dur: 1.6, gain: 0.16, bright: 0.4 });
  });
  synth.reverb(bgm, { mix: 0.15 });
  synth.writeWav(bgm, out);
  return { grid };
}

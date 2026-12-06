// 配乐：有节奏的拨弦，C 大调五声，120 BPM，像机器的节拍。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 120, meter: [4, 4], offset: 0.2, sections: [{ name: '搭建', start: 0.2, end: 2.8 }, { name: '运转', start: 2.8, end: duration }], hits: [{ name: '开机', at: 2.8 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['C5', 'E5', 'G4', 'E5', 'D5', 'C5', 'A4', 'G4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.2) return;
    synth.qin(bgm, { at, note: tune[i % tune.length], dur: 0.6, gain: at > 2.8 ? 0.14 : 0.08, bright: 0.85, vibrato: 0 });
    if (i % 2 === 0 && at > 2.8) synth.knock(bgm, { at, gain: 0.08, seed: i });
  });
  synth.reverb(bgm, { mix: 0.12 });
  synth.writeWav(bgm, out);
  return { grid };
}

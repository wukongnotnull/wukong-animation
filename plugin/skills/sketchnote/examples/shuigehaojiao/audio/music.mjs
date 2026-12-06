// 配乐：轻快干净的拨弦，C 大调，100 BPM，两拍一个音的短句加根音，像边想边记。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 100, meter: [4, 4], offset: 0.2, sections: [{ name: '标题', start: 0.2, end: 3 }, { name: '要点', start: 3, end: 10.4 }, { name: '结论', start: 10.4, end: 13.4 }, { name: '全页', start: 13.4, end: duration }], hits: [{ name: '结论', at: 11.9 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['E4', 'G4', 'C5', 'G4', 'A4', 'G4', 'E4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'C5', 'A4', 'G4'];
  const roots = ['C3', 'A2', 'F2', 'G2'];
  beats.forEach((at, i) => {
    if (at > duration - 1.6) return;
    synth.qin(bgm, { at, note: tune[i % tune.length], dur: 0.9, gain: 0.15, bright: 0.8, vibrato: 0, pan: i % 2 ? 0.25 : -0.25 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: roots[(i / 4) % roots.length], dur: 2.2, gain: 0.15, bright: 0.45, vibrato: 0 });
  });
  for (const [note, gain] of [['C3', 0.22], ['E4', 0.14], ['G4', 0.12], ['C5', 0.12]]) synth.qin(bgm, { at: 11.9, note, dur: 2.4, gain, bright: 0.7, vibrato: 0.05 });
  synth.qin(bgm, { at: 15.2, note: 'C3', dur: 1.5, gain: 0.2, bright: 0.5 });
  synth.reverb(bgm, { mix: 0.14, size: 0.6 });
  synth.writeWav(bgm, out);
  return { grid };
}

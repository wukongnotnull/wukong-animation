// 配乐：默片钢琴式的轻快拨弦，C 大调，132 BPM，跳跃的切分。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 132, meter: [4, 4], offset: 0.2, sections: [{ name: '字幕', start: 0.2, end: 3.5 }, { name: '街上', start: 3.5, end: 8 }, { name: '水洼', start: 8, end: 11.5 }, { name: '完', start: 11.5, end: duration }], hits: [{ name: '吹走', at: 5.0 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['C5', 'E5', 'G5', 'E5', 'F5', 'D5', 'B4', 'G4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.5) return;
    synth.qin(bgm, { at, note: tune[i % tune.length], dur: 0.5, gain: 0.14, bright: 0.95, vibrato: 0 });
    if (i % 2 === 0) synth.qin(bgm, { at, note: i % 4 ? 'G3' : 'C3', dur: 0.6, gain: 0.12, bright: 0.6 });
  });
  synth.reverb(bgm, { mix: 0.12 });
  synth.writeWav(bgm, out);
  return { grid };
}

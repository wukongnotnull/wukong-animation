// 配乐：夜里的拨弦，A 羽五声，72 BPM，像灯一圈圈转的循环短句。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 72, meter: [4, 4], offset: 0.3, sections: [{ name: '点灯', start: 0.3, end: 4 }, { name: '转影', start: 4, end: 11.5 }, { name: '灯影', start: 11.5, end: duration }], hits: [{ name: '点灯', at: 0.3 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const loop = ['A3', 'C4', 'D4', 'E4', 'G4', 'E4', 'D4', 'C4'];
  beats.forEach((at, i) => {
    if (at > duration - 2) return;
    synth.qin(bgm, { at, note: loop[i % loop.length], dur: 2.2, gain: i % 4 === 0 ? 0.26 : 0.16, bright: 0.55, pan: Math.sin(i * 0.8) * 0.4 });
  });
  synth.qin(bgm, { at: duration - 2.2, note: 'A2', dur: 3, gain: 0.3, bright: 0.4 });
  synth.reverb(bgm, { mix: 0.3, size: 0.85 });
  synth.writeWav(bgm, out);
  return { grid };
}

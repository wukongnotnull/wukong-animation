// 配乐：低沉悬疑的拨弦，D 小调，72 BPM，稀疏的低音与不协和高音。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 72, meter: [4, 4], offset: 0.3, sections: [{ name: '档案', start: 0.3, end: 4 }, { name: '照片', start: 4, end: 8 }, { name: '记录', start: 8, end: 11.5 }, { name: '盖章', start: 11.5, end: duration }], hits: [{ name: '盖章', at: 12.6 }] };
  const { beats } = synth.grid({ ...grid, duration });
  beats.forEach((at, i) => {
    if (at > duration - 1.5) return;
    if (i % 2 === 0) synth.qin(bgm, { at, note: i % 4 ? 'A2' : 'D2', dur: 1.6, gain: 0.18, bright: 0.35 });
    if (i % 4 === 3) synth.qin(bgm, { at, note: ['F4', 'E4', 'G#4', 'F4'][(i >> 2) % 4], dur: 1.4, gain: 0.1, bright: 0.6, vibrato: 0.2 });
  });
  synth.reverb(bgm, { mix: 0.35, size: 0.9 });
  synth.writeWav(bgm, out);
  return { grid };
}

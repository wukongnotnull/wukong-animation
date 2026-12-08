// 配乐：通透的高音琶音，E 大调，96 BPM，长混响。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 96, meter: [4, 4], offset: 0.2, sections: [{ name: '透镜', start: 0.2, end: 3.5 }, { name: '放大', start: 3.5, end: 7.5 }, { name: '卡片', start: 7.5, end: 11 }, { name: '片名', start: 11, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const arp = ['E4', 'B4', 'E5', 'G#5', 'B5', 'G#5', 'E5', 'B4', 'C#4', 'A4', 'C#5', 'E5', 'A5', 'E5', 'C#5', 'A4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.5) return;
    synth.qin(bgm, { at, note: arp[(i * 2) % arp.length], dur: 1.2, gain: 0.1, bright: 0.9 });
    synth.qin(bgm, { at: at + 0.3125, note: arp[(i * 2 + 1) % arp.length], dur: 1.0, gain: 0.07, bright: 0.9 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: i % 8 ? 'A2' : 'E2', dur: 2.4, gain: 0.13, bright: 0.4 });
  });
  synth.reverb(bgm, { mix: 0.4, size: 0.9 });
  synth.writeWav(bgm, out);
  return { grid };
}

// 配乐：脉冲式的电子琶音与低音长音，E 小调，96 BPM，像雷达一圈圈扫过。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 96, meter: [4, 4], offset: 0.3, sections: [{ name: '扫描', start: 0.3, end: 3.5 }, { name: '古桥', start: 3.5, end: 7.5 }, { name: '测量', start: 7.5, end: 11 }, { name: '俯瞰', start: 11, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const arp = ['E4', 'G4', 'B4', 'E5', 'C4', 'E4', 'G4', 'C5', 'A3', 'C4', 'E4', 'A4', 'B3', 'D#4', 'F#4', 'B4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.5) return;
    synth.qin(bgm, { at, note: arp[i % arp.length], dur: 0.5, gain: 0.08, bright: 0.85 });
    synth.qin(bgm, { at: at + 0.3125, note: arp[(i + 1) % arp.length], dur: 0.4, gain: 0.05, bright: 0.85 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: ['E2', 'C2', 'A1', 'B1'][(i / 4) % 4], dur: 2.6, gain: 0.15, bright: 0.3 });
  });
  synth.reverb(bgm, { mix: 0.35 });
  synth.writeWav(bgm, out);
  return { grid };
}

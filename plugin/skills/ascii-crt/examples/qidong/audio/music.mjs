// 配乐：芯片感的方波式拨弦琶音，C 小调，128 BPM。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 128, meter: [4, 4], offset: 0.2, sections: [{ name: '自检', start: 0.2, end: 4 }, { name: '星球', start: 4, end: 8 }, { name: '载入', start: 8, end: 11.5 }, { name: '问候', start: 11.5, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const arp = ['C4', 'D#4', 'G4', 'C5', 'G4', 'D#4', 'A#3', 'D4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.2) return;
    synth.qin(bgm, { at, note: arp[i % arp.length], dur: 0.35, gain: 0.12, bright: 1, vibrato: 0 });
    synth.qin(bgm, { at: at + 0.23, note: arp[(i + 2) % arp.length], dur: 0.25, gain: 0.08, bright: 1, vibrato: 0 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: 'C3', dur: 1.6, gain: 0.13, bright: 0.6 });
  });
  synth.reverb(bgm, { mix: 0.1 });
  synth.writeWav(bgm, out);
  return { grid };
}

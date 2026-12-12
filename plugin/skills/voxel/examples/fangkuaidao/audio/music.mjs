// 配乐：轻快的拨弦琶音，G 大调，112 BPM，短混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 112, meter: [4, 4], offset: 0.2, sections: [{ name: '落下', start: 0.2, end: 4 }, { name: '长树', start: 4, end: 8 }, { name: '灯塔', start: 8, end: 11.5 }, { name: '片名', start: 11.5, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const arp = [['G4', 'B4', 'D5', 'B4'], ['E4', 'G4', 'B4', 'G4'], ['C4', 'E4', 'G4', 'E4'], ['D4', 'F#4', 'A4', 'F#4']], roots = ['G2', 'E2', 'C3', 'D3'];
  beats.forEach((at, i) => {
    if (at > duration - 1) return;
    const bar = Math.floor(i / 4) % 4;
    synth.qin(bgm, { at, note: arp[bar][i % 4], dur: 0.5, gain: 0.08, bright: 0.8, vibrato: 0 });
    synth.qin(bgm, { at: at + 0.27, note: arp[bar][(i + 2) % 4], dur: 0.35, gain: i > 16 ? 0.05 : 0.03, bright: 0.85, vibrato: 0, pan: 0.3 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: roots[bar], dur: 1.9, gain: 0.13, bright: 0.35, vibrato: 0 });
  });
  synth.qin(bgm, { at: duration - 1, note: 'G4', dur: 1, gain: 0.08, bright: 0.8 });
  synth.reverb(bgm, { mix: 0.2, size: 0.5 });
  synth.writeWav(bgm, out);
  return { grid };
}

// 配乐：舞厅味的拨弦，F 大调，104 BPM，低音走「一—五」的两拍步子，高音琶音向上爬；定版时落一个大和弦。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 104, meter: [4, 4], offset: 0.3, sections: [{ name: '日出', start: 0.3, end: 4 }, { name: '高楼', start: 4, end: 8 }, { name: '喷泉', start: 8, end: 11.5 }, { name: '铭牌', start: 11.5, end: duration }], hits: [{ name: '定版', at: 13.4 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const bass = ['F2', 'C3', 'D2', 'A2', 'Bb2', 'F2', 'C3', 'G2'];
  const arp = ['F4', 'A4', 'C5', 'F5', 'D4', 'F4', 'A4', 'D5', 'Bb3', 'D4', 'F4', 'Bb4', 'C4', 'E4', 'G4', 'C5'];
  beats.forEach((at, i) => {
    if (at > 13.3) return;
    if (i % 2 === 0) synth.qin(bgm, { at, note: bass[(i / 2) % bass.length], dur: 1.1, gain: 0.17, bright: 0.4, pan: -0.15 });
    if (at > 1.0) synth.qin(bgm, { at: at + (i % 2 ? 0.29 : 0), note: arp[i % arp.length], dur: 0.8, gain: 0.1, bright: 0.8, vibrato: 0.1, pan: 0.2 });
  });
  for (const [n, g] of [['F2', 0.22], ['C4', 0.1], ['F4', 0.11], ['A4', 0.1], ['C5', 0.09], ['F5', 0.08]]) synth.qin(bgm, { at: 13.4, note: n, dur: 2.2, gain: g, bright: 0.75, vibrato: 0.25 });
  synth.reverb(bgm, { mix: 0.3, size: 0.85 });
  synth.writeWav(bgm, out);
  return { grid };
}

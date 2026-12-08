// 配乐：干净的电子感拨弦（synth.qin，bright 高、vibrato 0），C 大调，120 BPM 的十六分音符琶音像时钟；
// 布线时只有低音的八分音符，按键之后琶音进来，全板点亮时琶音升高一个八度，定版落一个大和弦。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 120, meter: [4, 4], offset: 0.25, sections: [{ name: '布线', start: 0.25, end: 4 }, { name: '按键', start: 4, end: 7.5 }, { name: '芯片', start: 7.5, end: 11.5 }, { name: '点亮', start: 11.5, end: duration }], hits: [{ name: '定版', at: 13.6 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const bass = ['C2', 'C2', 'A1', 'A1', 'F1', 'F1', 'G1', 'G1'];
  const arp = ['C4', 'E4', 'G4', 'B4', 'A3', 'C4', 'E4', 'G4', 'F3', 'A3', 'C4', 'E4', 'G3', 'B3', 'D4', 'G4'];
  beats.forEach((at, i) => {
    if (at > 13.5) return;
    const bar = Math.floor(i / 4);
    synth.qin(bgm, { at, note: bass[bar % bass.length], dur: 0.45, gain: 0.15, bright: 0.5, vibrato: 0, pan: -0.1 });
    if (at < 5.1) return;
    for (let q = 0; q < 4; q++) {
      const n = arp[((bar % 4) * 4 + q) % arp.length], up = at > 11.5 ? 12 : 0;
      const midi = synth.freq(n) * 2 ** (up / 12);
      synth.qin(bgm, { at: at + q * 0.125, note: midi, dur: 0.3, gain: q === 0 ? 0.075 : 0.05, bright: 0.95, vibrato: 0, pan: ((q % 2) * 2 - 1) * 0.25 });
    }
  });
  for (const [n, g] of [['C2', 0.2], ['G3', 0.08], ['C4', 0.09], ['E4', 0.08], ['G4', 0.07], ['C5', 0.06], ['E5', 0.05]]) synth.qin(bgm, { at: 13.6, note: n, dur: 2.2, gain: g, bright: 0.8, vibrato: 0 });
  synth.reverb(bgm, { mix: 0.22, size: 0.6, damp: 0.5 });
  synth.writeWav(bgm, out);
  return { grid };
}

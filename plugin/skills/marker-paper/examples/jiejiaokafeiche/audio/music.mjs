// 配乐：松弛的拨弦，G 大调，92 BPM，切分的两音动机加行走的低音，像街角的午后。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 92, meter: [4, 4], offset: 0.3, sections: [{ name: '线稿', start: 0.3, end: 4 }, { name: '上色', start: 4, end: 11.2 }, { name: '收尾', start: 11.2, end: duration }], hits: [{ name: '落款', at: 13.9 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const bass = ['G2', 'B2', 'D3', 'E3', 'C3', 'E3', 'D3', 'F#2'];
  const lead = [['B3', 'D4'], ['D4', 'G4'], ['E4', 'G4'], ['D4', 'B3'], ['C4', 'E4'], ['E4', 'A4'], ['D4', 'F#4'], ['A3', 'D4']];
  beats.forEach((at, i) => {
    if (at > duration - 1.8) return;
    synth.qin(bgm, { at, note: bass[i % bass.length], dur: 1.1, gain: 0.16, bright: 0.4, vibrato: 0 });
    const [a, b] = lead[i % lead.length];
    if (i % 2 === 0) synth.qin(bgm, { at: at + 0.163, note: a, dur: 0.9, gain: 0.13, bright: 0.75, vibrato: 0, pan: -0.3 });
    synth.qin(bgm, { at: at + 0.326, note: b, dur: 1.0, gain: 0.12, bright: 0.75, vibrato: 0.05, pan: 0.3 });
  });
  for (const [note, gain] of [['G2', 0.22], ['D4', 0.13], ['B4', 0.11]]) synth.qin(bgm, { at: 13.9, note, dur: 1.1, gain, bright: 0.6, vibrato: 0.1 });
  synth.reverb(bgm, { mix: 0.18, size: 0.65 });
  synth.writeWav(bgm, out);
  return { grid };
}

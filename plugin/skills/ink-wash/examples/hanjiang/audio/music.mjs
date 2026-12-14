export default async function ({ synth, out, duration }) {
  const music = synth.buffer(duration);
  const notes = [[0.3, 'D3'], [2.3, 'A3'], [4.3, 'E4'], [5.3, 'D4'], [7.3, 'A3'], [8.3, 'G3'], [9.3, 'D3']];
  for (const [at, note] of notes) {
    synth.qin(music, { at, note, dur: Math.min(4, duration - at), gain: 0.32, bright: 0.4 });
  }
  synth.reverb(music, { mix: 0.28 });
  synth.writeWav(music, out);
  return { grid: { bpm: 60, meter: [4, 4], offset: 0.3, sections: [
    { name: '山起', start: 0.3, end: 4 }, { name: '舟行', start: 4, end: 8 }, { name: '题款', start: 8, end: duration },
  ], hits: [] } };
}

// 配乐：温暖的拨弦与钢琴式长音，G 大调，92 BPM，中等混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 92, meter: [4, 4], offset: 0.2, sections: [{ name: '三十年', start: 0.2, end: 3.5 }, { name: '起步', start: 3.5, end: 7.5 }, { name: '变化', start: 7.5, end: 11.5 }, { name: '三十周年', start: 11.5, end: duration }], hits: [] };
  const { beats, bars } = synth.grid({ ...grid, duration });
  const CH = [['G2', 'B3', 'D4', 'G4'], ['E2', 'B3', 'E4', 'G4'], ['C3', 'C4', 'E4', 'G4'], ['D3', 'A3', 'D4', 'F#4']];
  bars.forEach((at, i) => { if (at < duration - 1) synth.qin(bgm, { at, note: CH[i % 4][0], dur: 3, gain: 0.13, bright: 0.3, vibrato: 0.1 }); });
  beats.forEach((at, i) => { if (at < duration - 1) synth.qin(bgm, { at, note: CH[Math.floor(i / 4) % 4][1 + (i % 3)], dur: 1.2, gain: 0.06, bright: 0.6, vibrato: 0 }); });
  synth.qin(bgm, { at: duration - 1.3, note: 'G4', dur: 1.3, gain: 0.07, bright: 0.6 });
  synth.reverb(bgm, { mix: 0.3, size: 0.7 });
  synth.writeWav(bgm, out);
  return { grid };
}

// 配乐：鼓动性的进行曲低音与短促的铜管式和弦，A 小调，112 BPM；每次硬切压一记重音，片名处长和弦收住。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 112, meter: [4, 4], offset: 0.1, sections: [{ name: '高塔', start: 0.1, end: 4 }, { name: '锤', start: 4, end: 7.5 }, { name: '侧脸', start: 7.5, end: 11.5 }, { name: '人群', start: 11.5, end: duration }], hits: [{ name: '片名', at: 13.7 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const bass = ['A1', 'A2', 'E2', 'A2', 'C2', 'C3', 'G2', 'C3', 'F1', 'F2', 'C2', 'F2', 'E2', 'E3', 'B2', 'G#2'];
  beats.forEach((at, i) => {
    if (at > 13.5) return;
    synth.qin(bgm, { at, note: bass[i % bass.length], dur: 0.42, gain: 0.24, bright: 0.25, vibrato: 0 });
    if (i % 4 === 0) synth.knock(bgm, { at, gain: 0.16, seed: i });
    if (i % 4 === 2) synth.knock(bgm, { at, gain: 0.08, seed: i + 50 });
    if (at > 7.5 && i % 2 === 1) synth.qin(bgm, { at: at + 0.27, note: bass[i % bass.length].replace(/\d/, (d) => String(+d + 2)), dur: 0.25, gain: 0.07, bright: 0.9, vibrato: 0 });
  });
  // 硬切处的铜管式重音
  const stab = (at, notes, dur = 0.7, gain = 0.1) => notes.forEach((note, j) => synth.qin(bgm, { at: at + j * 0.01, note, dur, gain, bright: 0.95, vibrato: 0 }));
  stab(1.75, ['A3', 'C4', 'E4']); stab(2.15, ['A3', 'C4', 'E4']); stab(2.55, ['A3', 'C4', 'E4', 'A4'], 1.1, 0.12);
  stab(4, ['C4', 'E4', 'G4']); stab(7.5, ['F3', 'A3', 'C4', 'F4']); stab(11.5, ['E3', 'G#3', 'B3', 'E4']);
  ['A1', 'A2', 'E3', 'A3', 'C4', 'E4', 'A4'].forEach((note, j) => synth.qin(bgm, { at: 13.7 + j * 0.012, note, dur: 2.3, gain: 0.14, bright: 0.85, vibrato: 0.2 }));
  synth.reverb(bgm, { mix: 0.2, size: 0.65 });
  synth.writeWav(bgm, out);
  return { grid };
}

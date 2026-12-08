// 配乐：轻松的办公室小调，F 大调，100 BPM。低音每拍一下，高音拨弦走八分音符的分解和弦，
// 第二小节起后半拍一声轻「笃」；图表弹出时落一个亮的和音，结尾收在主音。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = {
    bpm: 100, meter: [4, 4], offset: 0.3,
    sections: [{ name: '表头', start: 0, end: 4.5 }, { name: '公式', start: 4.5, end: 9 }, { name: '色阶', start: 9, end: 13 }, { name: '合计', start: 13, end: duration }],
    hits: [{ name: '回车', at: 7.2 }, { name: '图表', at: 15.15 }],
  };
  const { beats } = synth.grid({ ...grid, duration });
  const chords = [['F4', 'A4', 'C5', 'E5'], ['D4', 'F4', 'A4', 'C5'], ['Bb3', 'D4', 'F4', 'A4'], ['C4', 'E4', 'G4', 'Bb4']];
  const bass = ['F2', 'D2', 'Bb1', 'C2'];
  beats.forEach((at, i) => {
    if (at > 16) return;
    const bar = Math.floor(i / 4) % 4, ch = chords[bar];
    const fade = Math.min(1, at / 1.2);
    synth.qin(bgm, { at, note: bass[bar], dur: 0.6, gain: 0.15 * fade, bright: 0.45, vibrato: 0 });
    synth.qin(bgm, { at, note: ch[(i * 2) % 4], dur: 0.4, gain: 0.07 * fade, bright: 0.85, vibrato: 0, pan: -0.2 });
    synth.qin(bgm, { at: at + 0.3, note: ch[(i * 2 + 1) % 4], dur: 0.35, gain: 0.06 * fade, bright: 0.85, vibrato: 0, pan: 0.2 });
    if (i >= 4 && i % 2) synth.knock(bgm, { at: at + 0.3, gain: 0.05, seed: i });
  });
  for (const [n, g] of [['F5', 0.1], ['A5', 0.08], ['C6', 0.08]]) synth.qin(bgm, { at: 15.15, note: n, dur: 1.8, gain: g, bright: 0.9, vibrato: 0.15 });
  synth.qin(bgm, { at: 16.2, note: 'F2', dur: 0.8, gain: 0.18, bright: 0.45 });
  synth.qin(bgm, { at: 16.2, note: 'F4', dur: 0.8, gain: 0.08, bright: 0.85 });
  synth.reverb(bgm, { mix: 0.16, size: 0.5 });
  synth.writeWav(bgm, out);
  return { grid };
}

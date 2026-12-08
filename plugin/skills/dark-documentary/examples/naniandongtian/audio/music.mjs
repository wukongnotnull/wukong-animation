// 配乐：低沉的长音铺底（D 小调的根音与五度，几层错开重叠）与稀疏的钢琴感单音；56 BPM，片名处一个低音收住。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 56, meter: [4, 4], offset: 0.3, sections: [{ name: '窗光', start: 0.3, end: 4.5 }, { name: '桌上', start: 4.5, end: 9.5 }, { name: '邮戳', start: 9.5, end: 14 }, { name: '片名', start: 14, end: duration }], hits: [{ name: '片名', at: 16.2 }] };
  // 铺底：每 3 秒重新拨一次、余音很长的低音，前后重叠成连续的长音
  const drone = [['D2', 'A2'], ['D2', 'A2'], ['A#1', 'F2'], ['C2', 'G2'], ['D2', 'A2'], ['A#1', 'F2'], ['D2', 'A2']];
  drone.forEach(([a, b], i) => {
    const at = 0.3 + i * 2.9;
    synth.qin(bgm, { at, note: a, dur: 6.5, gain: 0.22, bright: 0.08, vibrato: 0 });
    synth.qin(bgm, { at: at + 0.4, note: b, dur: 6, gain: 0.12, bright: 0.1, vibrato: 0 });
  });
  // 稀疏的单音：像在空屋里按下的几个钢琴键
  const notes = [[1.6, 'A4'], [4.9, 'F4'], [6.8, 'E4'], [9.9, 'D4'], [11.7, 'A4'], [13.4, 'G4'], [16.2, 'D4']];
  for (const [at, note] of notes) synth.qin(bgm, { at, note, dur: 3.2, gain: 0.1, bright: 0.62, vibrato: 0 });
  synth.qin(bgm, { at: 16.2, note: 'D1', dur: 2.8, gain: 0.2, bright: 0.05, vibrato: 0 });
  synth.reverb(bgm, { mix: 0.38, size: 0.88, damp: 0.5 });
  synth.writeWav(bgm, out);
  return { grid };
}

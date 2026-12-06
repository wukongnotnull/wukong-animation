// 配乐：悬疑的行走低音与冷色高音动机，D 小调，126 BPM；每镜开头一记和弦重音，片名处收住。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 126, meter: [4, 4], offset: 0.1, sections: [{ name: '铁轨', start: 0.1, end: 4 }, { name: '车窗', start: 4, end: 8 }, { name: '旋梯', start: 8, end: 12 }, { name: '片名', start: 12, end: duration }], hits: [{ name: '片名', at: 12.25 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const walk = ['D2', 'F2', 'A2', 'C3', 'D3', 'C3', 'A2', 'G#2', 'G2', 'A#2', 'D3', 'F3', 'E3', 'C#3', 'A2', 'E2'];
  const motif = ['A4', 'D5', 'C#5', 'A#4', 'A4', 'F4', 'G#4', 'A4'];
  beats.forEach((at, i) => {
    if (at > 12.1) return;
    synth.qin(bgm, { at, note: walk[i % walk.length], dur: 0.55, gain: 0.2, bright: 0.3, vibrato: 0 });
    if (i % 2 === 1) synth.knock(bgm, { at, gain: 0.07, seed: i, pan: 0.2 });
    if (i >= 4 && i % 2 === 0) synth.qin(bgm, { at: at + 0.16, note: motif[(i >> 1) % motif.length], dur: 0.9, gain: 0.1, bright: 0.85, vibrato: 0.5, pan: -0.25 });
  });
  for (const at of [4, 8]) ['D4', 'F4', 'A4', 'C#5'].forEach((note, j) => synth.qin(bgm, { at: at + j * 0.012, note, dur: 1.2, gain: 0.1, bright: 0.95, vibrato: 0 }));
  ['D2', 'D3', 'A3', 'F4', 'A4', 'E5'].forEach((note, j) => synth.qin(bgm, { at: 12.25 + j * 0.015, note, dur: 3.4, gain: 0.15, bright: 0.8, vibrato: 0.3 }));
  synth.reverb(bgm, { mix: 0.22, size: 0.7 });
  synth.writeWav(bgm, out);
  return { grid };
}

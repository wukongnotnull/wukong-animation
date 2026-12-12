// 配乐：轻快的拨弦与跳跃低音，D 大调，126 BPM，短混响；傍晚段落放稀。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 126, meter: [4, 4], offset: 0.2, sections: [{ name: '早晨', start: 0.2, end: 4 }, { name: '路口', start: 4, end: 8 }, { name: '火车', start: 8, end: 11.5 }, { name: '傍晚', start: 11.5, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const bass = ['D3', 'A2', 'B2', 'G2'], mel = ['F#5', 'A5', 'D6', 'A5', 'E5', 'G5', 'B5', 'G5', 'D5', 'F#5', 'A5', 'F#5', 'C#5', 'E5', 'A5', 'E5'];
  beats.forEach((at, i) => {
    if (at > duration - 1) return;
    const late = at > 11.5;
    if (i % 2 === 0) synth.qin(bgm, { at, note: bass[Math.floor(i / 4) % 4], dur: 0.45, gain: 0.12, bright: 0.45, vibrato: 0 });
    if (!late || i % 2 === 0) synth.qin(bgm, { at: at + 0.02, note: mel[i % 16], dur: late ? 1 : 0.35, gain: late ? 0.05 : 0.06, bright: 0.85, vibrato: 0 });
  });
  synth.reverb(bgm, { mix: 0.2, size: 0.5 });
  synth.writeWav(bgm, out);
  return { grid };
}

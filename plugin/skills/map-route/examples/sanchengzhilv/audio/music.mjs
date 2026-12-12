// 配乐：轻快的拨弦与跳动的低音，D 大调，108 BPM，中等混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 108, meter: [4, 4], offset: 0.2, sections: [{ name: '地图', start: 0.2, end: 3.5 }, { name: '第一段', start: 3.5, end: 7.5 }, { name: '第二段', start: 7.5, end: 11.5 }, { name: '全程', start: 11.5, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const bass = ['D3', 'D3', 'B2', 'B2', 'G2', 'G2', 'A2', 'A2'], mel = ['F#5', 'A5', 'D5', 'A5', 'E5', 'G5', 'B4', 'G5', 'D5', 'F#5', 'B4', 'F#5', 'C#5', 'E5', 'A4', 'E5'];
  beats.forEach((at, i) => {
    if (at > duration - 1) return;
    synth.qin(bgm, { at, note: bass[Math.floor(i / 2) % 8], dur: 0.5, gain: 0.12, bright: 0.4, vibrato: 0 });
    if (i >= 4) synth.qin(bgm, { at: at + 0.02, note: mel[i % 16], dur: 0.5, gain: 0.06, bright: 0.8, vibrato: 0 });
  });
  synth.reverb(bgm, { mix: 0.25, size: 0.6 });
  synth.writeWav(bgm, out);
  return { grid };
}

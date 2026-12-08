// 配乐：轻快明亮的拨弦，G 大调五声，84 BPM；线稿段稀疏、上色段加一层分解和弦，落款时一个高音收住。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 84, meter: [4, 4], offset: 0.3, sections: [{ name: '线稿', start: 0.3, end: 4 }, { name: '淡彩', start: 4, end: 8 }, { name: '点彩', start: 8, end: 11.5 }, { name: '落款', start: 11.5, end: duration }], hits: [{ name: '落款', at: 13.6 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const bass = ['G2', 'E2', 'C3', 'D3'], top = ['B4', 'D5', 'E5', 'G4', 'A4', 'D5', 'B4', 'G4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.6) return;
    if (i % 4 === 0) synth.qin(bgm, { at, note: bass[(i >> 2) % 4], dur: 2.4, gain: 0.16, bright: 0.45, vibrato: 0.1 });
    if (i % 2 === 1 || (at > 4 && i % 2 === 0)) synth.qin(bgm, { at: at + (i % 2 ? 0 : 0.18), note: top[i % 8], dur: 1.2, gain: at > 4 ? 0.09 : 0.07, bright: 0.7, vibrato: 0.05, pan: (i % 3) * 0.3 - 0.3 });
  });
  synth.qin(bgm, { at: 13.6, note: 'G5', dur: 2.2, gain: 0.12, bright: 0.8 });
  synth.reverb(bgm, { mix: 0.3, size: 0.75 });
  synth.writeWav(bgm, out);
  return { grid };
}

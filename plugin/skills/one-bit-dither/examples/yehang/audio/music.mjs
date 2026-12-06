// 配乐：安静的夜曲拨弦，A 小调，66 BPM，长音与稀疏的高音；天亮时转大调。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 66, meter: [4, 4], offset: 0.3, sections: [{ name: '夜海', start: 0.3, end: 4 }, { name: '灯塔', start: 4, end: 8 }, { name: '小船', start: 8, end: 11.5 }, { name: '天亮', start: 11.5, end: duration }], hits: [{ name: '亮灯', at: 4.4 }] };
  const { beats } = synth.grid({ ...grid, duration });
  beats.forEach((at, i) => {
    if (at > duration - 1.8) return;
    const dawn = at > 11.5;
    if (i % 2 === 0) synth.qin(bgm, { at, note: dawn ? ['C3', 'G3'][(i / 2) % 2] : ['A2', 'E3'][(i / 2) % 2], dur: 2.4, gain: 0.15, bright: 0.4 });
    if (i % 4 === 1) synth.qin(bgm, { at, note: dawn ? 'E5' : ['C5', 'B4', 'E5', 'A4'][(i >> 2) % 4], dur: 2, gain: 0.1, bright: 0.7, vibrato: 0.25 });
  });
  synth.reverb(bgm, { mix: 0.4, size: 0.9 });
  synth.writeWav(bgm, out);
  return { grid };
}

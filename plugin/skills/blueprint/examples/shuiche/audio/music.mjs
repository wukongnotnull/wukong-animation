// 配乐：理性、规整的拨弦琶音，E 小调五声，100 BPM，像绘图仪一样一格一格走。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 100, meter: [4, 4], offset: 0.2, sections: [{ name: '图框', start: 0.2, end: 4 }, { name: '结构', start: 4, end: 8 }, { name: '标注', start: 8, end: 11.5 }, { name: '运转', start: 11.5, end: duration }], hits: [{ name: '盖章', at: 13.2 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const arp = ['E4', 'G4', 'B4', 'D5', 'B4', 'G4', 'A4', 'B4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.2) return;
    synth.qin(bgm, { at, note: arp[i % arp.length], dur: 0.8, gain: 0.13, bright: 0.8, vibrato: 0 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: 'E3', dur: 1.8, gain: 0.15, bright: 0.4 });
  });
  synth.reverb(bgm, { mix: 0.18 });
  synth.writeWav(bgm, out);
  return { grid };
}

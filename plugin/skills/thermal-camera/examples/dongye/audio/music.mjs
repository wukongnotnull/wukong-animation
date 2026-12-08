// 配乐：冷冽的低频长音与零星的高音，D 小调，70 BPM，像冬夜里的寂静。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 70, meter: [4, 4], offset: 0.3, sections: [{ name: '小屋', start: 0.3, end: 3.5 }, { name: '猫', start: 3.5, end: 7.5 }, { name: '路人', start: 7.5, end: 11 }, { name: '白热', start: 11, end: duration }], hits: [{ name: '切换', at: 11.6 }] };
  const { beats } = synth.grid({ ...grid, duration });
  beats.forEach((at, i) => {
    if (at > duration - 2) return;
    if (i % 4 === 0) synth.qin(bgm, { at, note: ['D2', 'A#1', 'F2', 'C2'][(i / 4) % 4], dur: 3.4, gain: 0.16, bright: 0.3 });
    if (i % 2 === 1) synth.qin(bgm, { at, note: ['A5', 'F5', 'D6', 'E5', 'C6', 'A5'][(i >> 1) % 6], dur: 1.8, gain: 0.06, bright: 0.95, vibrato: 0.15 });
  });
  synth.reverb(bgm, { mix: 0.45, size: 0.95 });
  synth.writeWav(bgm, out);
  return { grid };
}

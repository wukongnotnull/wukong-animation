// 配乐：街机式的快速琶音与低音推进，A 小调，140 BPM。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 140, meter: [4, 4], offset: 0.1, sections: [{ name: '待机', start: 0.1, end: 3.5 }, { name: '战斗', start: 3.5, end: 11.5 }, { name: '排行', start: 11.5, end: duration }], hits: [{ name: '命中', at: 9.0 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const arp = ['A4', 'C5', 'E5', 'A5', 'G5', 'E5', 'D5', 'E5'];
  beats.forEach((at, i) => {
    if (at > duration - 1) return;
    const fight = at > 3.5 && at < 11.5;
    synth.qin(bgm, { at, note: arp[i % arp.length], dur: 0.22, gain: fight ? 0.12 : 0.08, bright: 1, vibrato: 0 });
    if (fight) synth.qin(bgm, { at: at + 0.21, note: arp[(i + 3) % arp.length], dur: 0.18, gain: 0.08, bright: 1 });
    if (i % 2 === 0) synth.qin(bgm, { at, note: i % 8 < 4 ? 'A2' : 'F2', dur: 0.3, gain: 0.13, bright: 0.8 });
  });
  synth.writeWav(bgm, out);
  return { grid };
}

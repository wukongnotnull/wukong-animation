// 配乐：抒情的竖琴式拨弦与长音，D 小调转 F 大调，76 BPM，宽广混响。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 76, meter: [3, 4], offset: 0.3, sections: [{ name: '古城', start: 0.3, end: 4 }, { name: '街道', start: 4, end: 8 }, { name: '点灯', start: 8, end: 11.5 }, { name: '入夜', start: 11.5, end: duration }], hits: [{ name: '点灯', at: 9.0 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const arp = ['D3', 'A3', 'F4', 'A4', 'D4', 'A3'];
  beats.forEach((at, i) => {
    if (at > duration - 1.5) return;
    synth.qin(bgm, { at, note: arp[i % arp.length], dur: 1.6, gain: 0.11, bright: 0.6, vibrato: 0.1 });
    if (i % 3 === 0) synth.qin(bgm, { at, note: ['A4', 'F4', 'C5', 'A4'][(i / 3) % 4], dur: 2.4, gain: 0.12, bright: 0.7, vibrato: 0.3 });
  });
  synth.qin(bgm, { at: 9.0, note: 'F5', dur: 3, gain: 0.14, bright: 0.8 });
  synth.reverb(bgm, { mix: 0.45, size: 0.95 });
  synth.writeWav(bgm, out);
  return { grid };
}

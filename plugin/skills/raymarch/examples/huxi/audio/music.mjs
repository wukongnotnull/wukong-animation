// 配乐：柔软的电子感拨弦，F 大调，84 BPM，长混响，像呼吸一样一起一伏。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 84, meter: [4, 4], offset: 0.3, sections: [{ name: '落下', start: 0.3, end: 3.5 }, { name: '相融', start: 3.5, end: 7.5 }, { name: '生长', start: 7.5, end: 11 }, { name: '呼吸', start: 11, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const arp = ['F4', 'A4', 'C5', 'E5', 'D4', 'F4', 'A4', 'C5', 'A#3', 'D4', 'F4', 'A4', 'C4', 'E4', 'G4', 'C5'];
  beats.forEach((at, i) => {
    if (at > duration - 1.5) return;
    synth.qin(bgm, { at, note: arp[i % arp.length], dur: 1.4, gain: 0.1, bright: 0.65 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: ['F2', 'D2', 'A#1', 'C2'][(i / 4) % 4], dur: 2.8, gain: 0.15, bright: 0.3 });
  });
  synth.reverb(bgm, { mix: 0.4, size: 0.9 });
  synth.writeWav(bgm, out);
  return { grid };
}

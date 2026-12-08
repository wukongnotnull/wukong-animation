// 配乐：清亮的高音分解和弦与低音长音，A 大调，76 BPM，长混响。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 76, meter: [4, 4], offset: 0.4, sections: [{ name: '亮起', start: 0.4, end: 3.5 }, { name: '刻面', start: 3.5, end: 7.5 }, { name: '变色', start: 7.5, end: 11 }, { name: '片名', start: 11, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const arp = ['A4', 'C#5', 'E5', 'A5', 'F#4', 'A4', 'C#5', 'F#5', 'D4', 'F#4', 'A4', 'D5', 'E4', 'G#4', 'B4', 'E5'];
  beats.forEach((at, i) => {
    if (at > duration - 1.8) return;
    synth.qin(bgm, { at, note: arp[i % arp.length], dur: 1.6, gain: 0.09, bright: 1 });
    synth.qin(bgm, { at: at + 0.39, note: arp[(i + 2) % arp.length].replace(/\d/, (d) => String(+d + 1)), dur: 1.0, gain: 0.05, bright: 1 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: ['A2', 'F#2', 'D2', 'E2'][(i / 4) % 4], dur: 3.2, gain: 0.14, bright: 0.3 });
  });
  synth.reverb(bgm, { mix: 0.45, size: 0.95 });
  synth.writeWav(bgm, out);
  return { grid };
}

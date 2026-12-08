// 配乐：清新的青春感拨弦，A 大调，108 BPM，流动的分解和弦加明亮旋律。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 108, meter: [4, 4], offset: 0.2, sections: [{ name: '山坡', start: 0.2, end: 3.5 }, { name: '纸飞机', start: 3.5, end: 7.5 }, { name: '眼睛', start: 7.5, end: 11 }, { name: '飞远', start: 11, end: duration }], hits: [{ name: '掷出', at: 5.6 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const arp = ['A3', 'E4', 'A4', 'C#5', 'E4', 'A4', 'D4', 'F#4'], mel = ['E5', 'C#5', 'A4', 'B4', 'C#5', 'E5', 'F#5', 'E5'];
  beats.forEach((at, i) => {
    if (at > duration - 1.2) return;
    synth.qin(bgm, { at, note: arp[i % arp.length], dur: 0.6, gain: 0.1, bright: 0.6 });
    if (i % 2 === 0) synth.qin(bgm, { at, note: mel[(i / 2) % mel.length], dur: 1.0, gain: 0.13, bright: 0.85, vibrato: 0.2 });
  });
  synth.reverb(bgm, { mix: 0.25 });
  synth.writeWav(bgm, out);
  return { grid };
}

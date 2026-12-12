// 配乐：轻柔的八音盒式拨弦与钢片琴高音，D 大调，90 BPM，中等混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 90, meter: [4, 4], offset: 0.2, sections: [{ name: '封面', start: 0.2, end: 4 }, { name: '森林', start: 4, end: 8 }, { name: '早晨', start: 8, end: 11.5 }, { name: '片名', start: 11.5, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const mel = ['F#5', 'A5', 'D6', 'A5', 'B5', 'A5', 'F#5', 'E5', 'G5', 'B5', 'E6', 'B5', 'A5', 'F#5', 'E5', 'D5'], roots = ['D3', 'B2', 'G2', 'A2'];
  beats.forEach((at, i) => {
    if (at > duration - 1) return;
    synth.qin(bgm, { at, note: mel[i % 16], dur: 1, gain: i < 8 ? 0.05 : 0.07, bright: 0.85, vibrato: 0 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: roots[Math.floor(i / 4) % 4], dur: 2.6, gain: 0.11, bright: 0.35, vibrato: 0.1 });
    if (i % 4 === 2 && i > 12) synth.qin(bgm, { at: at + 0.33, note: mel[(i + 5) % 16].replace('5', '6'), dur: 0.6, gain: 0.03, bright: 1, vibrato: 0 });
  });
  synth.qin(bgm, { at: duration - 1, note: 'D6', dur: 1, gain: 0.06, bright: 0.9 });
  synth.reverb(bgm, { mix: 0.35, size: 0.7 });
  synth.writeWav(bgm, out);
  return { grid };
}

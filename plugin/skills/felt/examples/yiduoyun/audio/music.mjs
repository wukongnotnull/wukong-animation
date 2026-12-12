// 配乐：温暖的拨弦和口哨般的高音，G 大调，88 BPM，中等混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 88, meter: [4, 4], offset: 0.2, sections: [{ name: '山丘', start: 0.2, end: 4 }, { name: '云来了', start: 4, end: 7.5 }, { name: '下雨', start: 7.5, end: 11.5 }, { name: '天晴', start: 11.5, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const chords = [['G3', 'B3', 'D4'], ['E3', 'G3', 'B3'], ['C3', 'E3', 'G3'], ['D3', 'F#3', 'A3']];
  const whistle = ['D5', 'B4', 'G4', 'B4', 'C5', 'E5', 'D5', 'B4', 'A4', 'C5', 'B4', 'G4', 'A4', 'B4', 'D5', 'G5'];
  beats.forEach((at, i) => {
    if (at > duration - 1) return;
    const bar = Math.floor(i / 4) % 4, ch = chords[bar];
    synth.qin(bgm, { at, note: ch[i % 3], dur: 0.9, gain: 0.07, bright: 0.5, vibrato: 0 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: ch[0].replace('3', '2'), dur: 2.6, gain: 0.12, bright: 0.3 });
    if (i >= 8 && i % 2 === 0) synth.qin(bgm, { at, note: whistle[(i / 2) % whistle.length], dur: 1.2, gain: 0.045, bright: 0.85, vibrato: 0.5 });
  });
  synth.reverb(bgm, { mix: 0.32, size: 0.75 });
  synth.writeWav(bgm, out);
  return { grid };
}

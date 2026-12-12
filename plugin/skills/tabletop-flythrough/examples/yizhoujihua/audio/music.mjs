// 配乐：轻快干净的拨弦与轻打击，C 大调，104 BPM，短混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 104, meter: [4, 4], offset: 0.2, sections: [{ name: '桌面', start: 0.2, end: 3.5 }, { name: '周一周二', start: 3.5, end: 7.5 }, { name: '周三', start: 7.5, end: 11.5 }, { name: '一周', start: 11.5, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const CH = [['C4', 'E4', 'G4'], ['A3', 'C4', 'E4'], ['F3', 'A3', 'C4'], ['G3', 'B3', 'D4']];
  beats.forEach((at, i) => {
    if (at > duration - 1) return;
    const ch = CH[Math.floor(i / 4) % 4];
    synth.qin(bgm, { at, note: ch[i % 3], dur: 0.6, gain: 0.07, bright: 0.8, vibrato: 0 });
    synth.qin(bgm, { at: at + 0.29, note: ch[(i + 1) % 3].replace('4', '5').replace('3', '4'), dur: 0.4, gain: 0.04, bright: 0.9, vibrato: 0 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: ch[0].replace(/\d/, (d) => String(Number(d) - 1)), dur: 2, gain: 0.11, bright: 0.35 });
    if (i % 2 === 1) synth.knock(bgm, { at, gain: 0.04, seed: i });
  });
  synth.reverb(bgm, { mix: 0.2, size: 0.5 });
  synth.writeWav(bgm, out);
  return { grid };
}

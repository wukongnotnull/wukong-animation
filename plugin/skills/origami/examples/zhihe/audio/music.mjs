// 配乐：清淡的五声音阶拨弦（带吟揉），72 BPM，长混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 72, meter: [4, 4], offset: 0.3, sections: [{ name: '对折', start: 0.3, end: 4 }, { name: '成鹤', start: 4, end: 7.5 }, { name: '飞', start: 7.5, end: 11.5 }, { name: '远方', start: 11.5, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const mel = ['A4', null, 'C5', 'D5', 'E5', null, 'D5', null, 'G5', 'E5', null, 'D5', 'C5', null, 'A4', null];
  beats.forEach((at, i) => {
    if (at > duration - 1.2) return;
    if (mel[i % 16]) synth.qin(bgm, { at, note: mel[i % 16], dur: 2.4, gain: 0.08, bright: 0.5, vibrato: 0.7, slide: i % 5 === 2 ? 2 : 0 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: i % 8 ? 'E2' : 'A2', dur: 4, gain: 0.12, bright: 0.3, vibrato: 0.3 });
  });
  synth.reverb(bgm, { mix: 0.45, size: 0.9 });
  synth.writeWav(bgm, out);
  return { grid };
}

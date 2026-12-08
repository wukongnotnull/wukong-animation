// 配乐：会议室里的讲解铺底。synth.bed 的柔和 pad 与低音（96 BPM，前 4 小节无鼓，之后进轻鼓与琶音），压得很低；
// 结论写出时加一个拨弦大三和弦，便签贴上时点一个高音。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = {
    bpm: 96, meter: [4, 4], offset: 0.1,
    sections: [{ name: '本金', start: 0.1, end: 5.4 }, { name: '柱子', start: 5.4, end: 11 }, { name: '曲线', start: 11, end: 16.1 }, { name: '结论', start: 16.1, end: duration }],
    hits: [{ name: '结论', at: 16.35 }, { name: '便签', at: 18.15 }],
  };
  synth.bed(bgm, { from: 0.1, to: duration, gain: 0.32, seed: 69 });
  for (const [note, gain] of [['C3', 0.16], ['E4', 0.1], ['G4', 0.1], ['C5', 0.09]]) synth.qin(bgm, { at: 16.35, note, dur: 2.6, gain, bright: 0.75, vibrato: 0 });
  synth.qin(bgm, { at: 18.15, note: 'E5', dur: 1.2, gain: 0.07, bright: 0.9, vibrato: 0 });
  synth.reverb(bgm, { mix: 0.12, size: 0.5 });
  synth.writeWav(bgm, out);
  return { grid };
}

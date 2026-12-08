// 配乐：利落的电子节拍与短音，A 小调，110 BPM；告警处停一拍，通过后转大调。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 110, meter: [4, 4], offset: 0.2, sections: [{ name: '扫入', start: 0.2, end: 3.5 }, { name: '查看', start: 3.5, end: 7.5 }, { name: '告警', start: 7.5, end: 11 }, { name: '通过', start: 11, end: duration }], hits: [{ name: '告警', at: 8.0 }, { name: '通过', at: 11.9 }] };
  const { beats } = synth.grid({ ...grid, duration });
  beats.forEach((at, i) => {
    if (at > duration - 1 || (at > 7.9 && at < 8.6)) return;
    const major = at > 11.9;
    synth.qin(bgm, { at, note: i % 2 ? (major ? 'E3' : 'E3') : (major ? 'C3' : 'A2'), dur: 0.25, gain: 0.13, bright: 0.5 });
    synth.qin(bgm, { at: at + 0.27, note: major ? ['E5', 'G5', 'C6', 'G5'][i % 4] : ['A4', 'C5', 'E5', 'C5'][i % 4], dur: 0.18, gain: 0.07, bright: 0.9 });
  });
  synth.writeWav(bgm, out);
  return { grid };
}

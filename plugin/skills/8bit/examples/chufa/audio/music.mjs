// 配乐：芯片感的跳跃旋律，C 大调，150 BPM；顶块与过关处有上行琶音。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 150, meter: [4, 4], offset: 0.1, sections: [{ name: '标题', start: 0.1, end: 3.5 }, { name: '奔跑', start: 3.5, end: 8 }, { name: '顶块', start: 8, end: 11.5 }, { name: '过关', start: 11.5, end: duration }], hits: [{ name: '顶块', at: 9.0 }, { name: '过关', at: 12.2 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['E5', 'E5', 'C5', 'E5', 'G5', 'G4', 'C5', 'G4', 'E4', 'A4', 'B4', 'A#4', 'A4', 'G4', 'E5', 'G5'];
  beats.forEach((at, i) => {
    if (at > 12.1) return;
    synth.qin(bgm, { at, note: tune[i % tune.length], dur: 0.25, gain: 0.12, bright: 1, vibrato: 0 });
    if (i % 2 === 0) synth.qin(bgm, { at, note: i % 4 ? 'G2' : 'C3', dur: 0.3, gain: 0.12, bright: 0.8 });
  });
  ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'].forEach((n, k) => synth.qin(bgm, { at: 12.2 + k * 0.12, note: n, dur: 0.5, gain: 0.14, bright: 1 }));
  synth.writeWav(bgm, out);
  return { grid };
}

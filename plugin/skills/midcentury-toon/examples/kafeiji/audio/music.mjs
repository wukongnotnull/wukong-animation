// 配乐：轻快摇摆的行走低音（拨弦低音每拍一下、摇摆八分）与高音拨弦小旋律，C 大调，132 BPM；按钮处停一拍，闪光处收一个上行。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 132, meter: [4, 4], offset: 0.2, sections: [{ name: '厨房', start: 0.2, end: 3.5 }, { name: '按钮', start: 3.5, end: 7.5 }, { name: '滴', start: 7.5, end: 10.5 }, { name: '满意', start: 10.5, end: duration }], hits: [{ name: '按钮', at: 4.4 }, { name: '闪光', at: 9.5 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const beat = 60 / 132, swing = beat * 0.62;
  const bass = ['C3', 'E3', 'G3', 'A3', 'F3', 'A3', 'C4', 'A3', 'G3', 'B2', 'D3', 'F3', 'C3', 'G2', 'A2', 'B2'];
  const tune = ['E5', null, 'G5', 'E5', 'A5', null, 'G5', null, 'F5', 'D5', null, 'B4', 'C5', null, 'E5', 'G5'];
  beats.forEach((at, i) => {
    if (at > duration - 1.2) return;
    if (at > 4.35 && at < 4.85) return;
    synth.qin(bgm, { at, note: bass[i % bass.length], dur: 0.45, gain: 0.2, bright: 0.45, vibrato: 0 });
    synth.knock(bgm, { at: at + swing, gain: 0.05, seed: i });
    const n = tune[i % tune.length];
    if (n && at > 1.0) synth.qin(bgm, { at: at + (i % 2 ? swing : 0), note: n, dur: 0.3, gain: 0.1, bright: 0.9, vibrato: 0 });
  });
  ['C5', 'E5', 'G5', 'C6'].forEach((n, i) => synth.qin(bgm, { at: 9.5 + i * 0.07, note: n, dur: 0.6, gain: 0.1, bright: 1, vibrato: 0 }));
  synth.qin(bgm, { at: duration - 1.1, note: 'C3', dur: 1.1, gain: 0.22, bright: 0.4 });
  synth.qin(bgm, { at: duration - 1.1, note: 'G4', dur: 1.1, gain: 0.1, bright: 0.8 });
  synth.reverb(bgm, { mix: 0.12, size: 0.4 });
  synth.writeWav(bgm, out);
  return { grid };
}

// 配乐：安静的电子脉冲与长音，C 小调，80 BPM，像实验室里的仪器声。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 80, meter: [4, 4], offset: 0.2, sections: [{ name: '对焦', start: 0.2, end: 3.5 }, { name: '高倍', start: 3.5, end: 7.5 }, { name: '分裂', start: 7.5, end: 11 }, { name: '两个', start: 11, end: duration }], hits: [{ name: '换倍率', at: 3.6 }] };
  const { beats } = synth.grid({ ...grid, duration });
  beats.forEach((at, i) => {
    if (at > duration - 1.5) return;
    synth.qin(bgm, { at, note: i % 2 ? 'G4' : 'C5', dur: 0.4, gain: 0.06, bright: 0.9 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: ['C3', 'A#2', 'G#2', 'G2'][(i / 4) % 4], dur: 3, gain: 0.14, bright: 0.35 });
    if (at > 7.5 && i % 2 === 0) synth.qin(bgm, { at: at + 0.375, note: ['D#5', 'F5', 'G5', 'A#5'][(i / 2) % 4], dur: 1.2, gain: 0.07, bright: 0.8 });
  });
  ['C4', 'D#4', 'G4', 'C5'].forEach((n, k) => synth.qin(bgm, { at: 11.6 + k * 0.12, note: n, dur: 2.4, gain: 0.1, bright: 0.7 }));
  synth.reverb(bgm, { mix: 0.35 });
  synth.writeWav(bgm, out);
  return { grid };
}

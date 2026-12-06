// 配乐：极简的拨弦脉冲，A 小调五声，90 BPM，像机器稳定地走。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 90, meter: [4, 4], offset: 0.2, sections: [{ name: '起笔', start: 0.2, end: 4 }, { name: '等高线', start: 4, end: 8 }, { name: '换笔', start: 8, end: 11.5 }, { name: '标注', start: 11.5, end: duration }], hits: [{ name: '换笔', at: 8.0 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const seq = ['A3', 'C4', 'E4', 'A4', 'G4', 'E4', 'D4', 'C4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.2) return;
    synth.qin(bgm, { at, note: seq[i % seq.length], dur: 0.9, gain: 0.12, bright: 0.7, vibrato: 0 });
  });
  synth.reverb(bgm, { mix: 0.2 });
  synth.writeWav(bgm, out);
  return { grid };
}

// 配乐：夜里很疏的拨弦，A 羽五声（A C D E G），66 BPM；低音像脚步，两拍一下。望见灯火时落一个亮的长音。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 66, meter: [4, 4], offset: 0.4, sections: [{ name: '芦苇荡', start: 0.4, end: 4 }, { name: '树林', start: 4, end: 8 }, { name: '小桥', start: 8, end: 11.5 }, { name: '灯火', start: 11.5, end: duration }], hits: [{ name: '亮灯', at: 13.2 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['A3', 'E4', 'D4', 'C4', 'A3', 'G3', 'A3', 'C4', 'D4', 'E4', 'G4', 'E4', 'D4', 'C4', 'A3', 'E3'];
  beats.forEach((at, i) => {
    if (at > 12.6) return;
    if (i % 2 === 0) synth.qin(bgm, { at, note: i % 8 < 4 ? 'A2' : 'E2', dur: 2.6, gain: 0.2, bright: 0.25, pan: -0.2 });
    if (at > 1.6) synth.qin(bgm, { at, note: tune[i % tune.length], dur: 1.8, gain: 0.13, bright: 0.5, vibrato: 0.35, pan: 0.2 });
  });
  synth.qin(bgm, { at: 13.2, note: 'A2', dur: 3, gain: 0.26, bright: 0.3 });
  synth.qin(bgm, { at: 13.2, note: 'E4', dur: 2.6, gain: 0.17, bright: 0.7, vibrato: 0.4 });
  synth.qin(bgm, { at: 13.9, note: 'A4', dur: 2.2, gain: 0.13, bright: 0.75, vibrato: 0.4 });
  synth.reverb(bgm, { mix: 0.34, size: 0.88 });
  synth.writeWav(bgm, out);
  return { grid };
}

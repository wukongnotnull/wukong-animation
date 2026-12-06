// 配乐：朴素的拨弦，G 宫五声（G A B D E），84 BPM；日出时落一个低音。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 84, meter: [4, 4], offset: 0.3, sections: [{ name: '拓印', start: 0.3, end: 4 }, { name: '牛与犁', start: 4, end: 8 }, { name: '泥浪', start: 8, end: 11.5 }, { name: '日出', start: 11.5, end: duration }], hits: [{ name: '日出', at: 12.3 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['G3', 'D4', 'E4', 'D4', 'B3', 'A3', 'G3', 'E3', 'G3', 'A3', 'B3', 'D4', 'E4', 'D4', 'B3', 'G3'];
  beats.forEach((at, i) => {
    if (at > duration - 1.6) return;
    if (i % 2 === 0) synth.qin(bgm, { at, note: i % 8 < 4 ? 'G2' : 'D2', dur: 2.2, gain: 0.2, bright: 0.3, pan: -0.15 });
    if (at > 1.4) synth.qin(bgm, { at, note: tune[i % tune.length], dur: 1.2, gain: 0.16, bright: 0.6, vibrato: 0.2, pan: 0.15 });
  });
  synth.qin(bgm, { at: 12.3, note: 'G2', dur: 3, gain: 0.3, bright: 0.35 });
  synth.qin(bgm, { at: 13.3, note: 'D4', dur: 2, gain: 0.2, bright: 0.7, vibrato: 0.3 });
  synth.reverb(bgm, { mix: 0.22, size: 0.7 });
  synth.writeWav(bgm, out);
  return { grid };
}

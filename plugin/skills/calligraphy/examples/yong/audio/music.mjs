// 配乐：古琴感的拨弦（synth.qin，低亮度、长吟揉），原创的五声音阶旋律（G 商调：G A C D E），58 BPM；
// 音很稀，留出写字的停顿；落款时旋律回到主音，印章落下一声低音收住。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 58, meter: [4, 4], offset: 0.5, sections: [{ name: '点', start: 0.5, end: 3.5 }, { name: '八笔', start: 3.5, end: 9 }, { name: '捺', start: 9, end: 13 }, { name: '落款', start: 13, end: duration }], hits: [{ name: '印章', at: 16.1 }] };
  const { bars } = synth.grid({ ...grid, duration });
  // [时刻(秒), 音, 余音, 滑音]
  const tune = [
    [0.6, 'D3', 6, 0], [1.0, 'A3', 4, 0], [3.4, 'C4', 3, -1], [4.6, 'D4', 3, 0], [5.6, 'E4', 2.6, 0], [6.6, 'D4', 3, 0.5],
    [7.8, 'A3', 3.4, 0], [9.9, 'G3', 5, 0], [10.8, 'D4', 3, -1], [12.0, 'C4', 3, 0], [13.2, 'A3', 3, 0],
    [14.4, 'D4', 3, 0], [15.1, 'C4', 2.6, 0], [15.8, 'A3', 3, 0],
  ];
  tune.forEach(([at, note, dur, slide]) => synth.qin(bgm, { at, note, dur, gain: 0.2, bright: 0.32, vibrato: 0.7, slide, pan: 0.1 }));
  bars.forEach((at, i) => { if (at < duration - 3) synth.qin(bgm, { at, note: i % 2 ? 'D2' : 'G2', dur: 5, gain: 0.1, bright: 0.2, vibrato: 0.2, pan: -0.2 }); });
  synth.qin(bgm, { at: 16.1, note: 'G2', dur: 4, gain: 0.16, bright: 0.25, vibrato: 0.3 });
  synth.reverb(bgm, { mix: 0.38, size: 0.9 });
  synth.writeWav(bgm, out);
  return { grid };
}

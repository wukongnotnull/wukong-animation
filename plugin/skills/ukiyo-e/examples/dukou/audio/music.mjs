// 配乐：拨弦（synth.qin）奏原创的五声旋律（D 调「宫商角徵羽」式音阶 D E F# A B），72 BPM；
// 低音每小节一个长音；云带移开、题签落下时旋律升到高音区收住。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 72, meter: [4, 4], offset: 0.4, sections: [{ name: '墨线', start: 0.4, end: 4 }, { name: '色版', start: 4, end: 8 }, { name: '浪花', start: 8, end: 12 }, { name: '夕照', start: 12, end: duration }], hits: [{ name: '印章', at: 15.0 }] };
  const { bars } = synth.grid({ ...grid, duration });
  // 旋律：[拍序, 音, 时值(秒)]
  const tune = [
    [1, 'A4', 1.6], [2, 'B4', 0.9], [3, 'A4', 1.6], [4.5, 'F#4', 0.8], [5, 'E4', 1.8],
    [7, 'D4', 1.2], [8, 'E4', 0.8], [8.5, 'F#4', 0.8], [9, 'A4', 2.2],
    [11, 'B4', 1.0], [12, 'D5', 1.4], [13, 'B4', 0.8], [13.5, 'A4', 1.6], [15, 'F#4', 2.0],
    [16, 'E4', 1.0], [16.5, 'F#4', 0.8], [17, 'E4', 1.0], [18, 'D4', 2.4],
    [20, 'A4', 1.0], [21, 'D5', 1.2], [22, 'E5', 1.6], [23, 'D5', 0.9], [23.5, 'B4', 1.4],
    [25, 'A4', 1.2], [26, 'B4', 0.8], [27, 'D5', 2.4],
  ];
  tune.forEach(([b, note, dur]) => {
    const at = grid.offset + (b * 60) / grid.bpm;
    if (at < duration - 1.2) synth.qin(bgm, { at, note, dur: dur * 2.2, gain: 0.16, bright: 0.55, vibrato: 0.35, pan: 0.15 });
  });
  bars.forEach((at, i) => {
    if (at > duration - 2) return;
    synth.qin(bgm, { at, note: i % 2 ? 'A2' : 'D2', dur: 3.2, gain: 0.12, bright: 0.3, vibrato: 0.1, pan: -0.2 });
  });
  synth.qin(bgm, { at: 15.0, note: 'D3', dur: 3, gain: 0.12, bright: 0.4 });
  synth.qin(bgm, { at: 15.02, note: 'A3', dur: 3, gain: 0.08, bright: 0.4 });
  synth.reverb(bgm, { mix: 0.32, size: 0.85 });
  synth.writeWav(bgm, out);
  return { grid };
}

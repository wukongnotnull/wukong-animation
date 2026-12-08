// 配乐：轻快的拨弦，G 大调五声音阶，112 BPM。竹简段低音拖沓、旋律稀；造纸段跳起来；迎光段只留一串高音泛音；
// 最后一段回到全编制，片尾一个上行的收束。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 112, meter: [4, 4], offset: 0.2, sections: [{ name: '竹简', start: 0.2, end: 4 }, { name: '造纸', start: 4, end: 8 }, { name: '迎光', start: 8, end: 11.5 }, { name: '传开', start: 11.5, end: duration }], hits: [{ name: '叮', at: 9.7 }, { name: '完', at: 14.0 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['G4', 'A4', 'B4', 'D5', 'B4', 'A4', 'G4', 'E4', 'G4', 'A4', 'D5', 'E5', 'D5', 'B4', 'A4', 'B4'];
  const bass = ['G2', 'D3', 'E2', 'B2', 'C3', 'G2', 'D2', 'A2'];
  beats.forEach((at, i) => {
    if (at < 4) { // 竹简：沉、慢，像搬不动
      if (i % 2 === 0) synth.qin(bgm, { at, note: ['G2', 'G2', 'E2', 'D2'][(i >> 1) % 4], dur: 0.9, gain: 0.2, bright: 0.5, vibrato: 0, slide: i % 4 === 2 ? -1 : 0 });
      if (i % 4 === 1) synth.qin(bgm, { at, note: ['B3', 'A3', 'G3', 'E3'][(i >> 2) % 4], dur: 0.6, gain: 0.1, bright: 0.6, vibrato: 0 });
    } else if (at < 8) { // 造纸：跳跃的拨弦
      synth.qin(bgm, { at, note: bass[(i >> 1) % 8], dur: 0.45, gain: 0.18, bright: 0.65, vibrato: 0 });
      synth.qin(bgm, { at: at + 0.27, note: tune[i % 16], dur: 0.35, gain: 0.1, bright: 0.85, vibrato: 0, pan: 0.2 });
      if (i % 2) synth.qin(bgm, { at: at + 0.13, note: tune[(i + 3) % 16], dur: 0.25, gain: 0.06, bright: 0.9, vibrato: 0, pan: -0.3 });
    } else if (at < 11.4) { // 迎光：高音泛音一串
      if (i % 2 === 0) synth.qin(bgm, { at, note: ['D5', 'G5', 'B5', 'D6'][(i >> 1) % 4], dur: 1.6, gain: 0.07, bright: 0.9, vibrato: 0.3 });
      if (i % 4 === 0) synth.qin(bgm, { at, note: 'G2', dur: 2, gain: 0.12, bright: 0.4, vibrato: 0 });
    } else if (at < 13.95) { // 传开：全编制
      synth.qin(bgm, { at, note: bass[(i >> 1) % 8], dur: 0.45, gain: 0.18, bright: 0.65, vibrato: 0 });
      synth.qin(bgm, { at: at + 0.27, note: tune[(i + 8) % 16], dur: 0.35, gain: 0.1, bright: 0.85, vibrato: 0 });
    }
  });
  // 片尾：上行收束
  ['G4', 'B4', 'D5', 'G5'].forEach((n, k) => synth.qin(bgm, { at: 14.0 + k * 0.09, note: n, dur: 0.9, gain: 0.11, bright: 0.9, vibrato: 0 }));
  synth.qin(bgm, { at: 14.0, note: 'G2', dur: 1.0, gain: 0.2, bright: 0.5, vibrato: 0 });
  synth.reverb(bgm, { mix: 0.22, size: 0.6 });
  synth.writeWav(bgm, out);
  return { grid };
}

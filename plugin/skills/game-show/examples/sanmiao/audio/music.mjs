// 配乐：明快的综艺节拍，C 大调，120 BPM。「咚」每拍一下（第一拍更重），后半拍一声轻「嗒」，
// 亮音色的和弦切分；倒计时里只剩低音和心跳般的「咚」，揭晓时一串上行提示音，彩带时全体回来。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = {
    bpm: 120, meter: [4, 4], offset: 0,
    sections: [{ name: '片头', start: 0, end: 3.5 }, { name: '出题', start: 3.5, end: 6.5 }, { name: '倒计时', start: 6.5, end: 10 }, { name: '答对', start: 10, end: duration }],
    hits: [{ name: '片名', at: 1.0 }, { name: '锁定', at: 8.5 }, { name: '揭晓', at: 10.0 }, { name: '彩带', at: 12.0 }],
  };
  const { beats } = synth.grid({ ...grid, duration });
  const prog = [['C5', 'E5', 'G5'], ['A4', 'C5', 'E5'], ['F4', 'A4', 'C5'], ['G4', 'B4', 'D5']];
  const bass = ['C3', 'A2', 'F2', 'G2'];
  beats.forEach((at, i) => {
    if (at > 14.4) return;
    const bar = Math.floor(i / 4) % 4, tense = at >= 6.5 && at < 10;
    synth.knock(bgm, { at, gain: i % 4 === 0 ? 0.55 : 0.4, seed: 3 + (i % 4) });
    synth.qin(bgm, { at, note: bass[bar], dur: 0.45, gain: 0.16, bright: 0.5, vibrato: 0 });
    if (tense) return;
    synth.knock(bgm, { at: at + 0.25, gain: 0.12, seed: 50 + i, pan: 0.3 });
    // 和弦切分：拍上和后半拍各一下，亮音色
    for (const [k, n] of prog[bar].entries()) {
      if (i % 2 === 0) synth.qin(bgm, { at, note: n, dur: 0.2, gain: 0.05, bright: 1, vibrato: 0, pan: (k - 1) * 0.3 });
      else synth.qin(bgm, { at: at + 0.25, note: n, dur: 0.2, gain: 0.05, bright: 1, vibrato: 0, pan: (k - 1) * 0.3 });
    }
  });
  // 片头：片名四个字的上行
  ['C5', 'E5', 'G5', 'C6'].forEach((n, i) => synth.qin(bgm, { at: 1.0 + i * 0.25, note: n, dur: 0.4, gain: 0.12, bright: 1, vibrato: 0 }));
  // 揭晓：一串快速上行提示音 + 亮和音
  ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'E6', 'G6'].forEach((n, i) => synth.qin(bgm, { at: 10.0 + i * 0.05, note: n, dur: 0.3, gain: 0.08, bright: 1, vibrato: 0 }));
  for (const n of ['C6', 'E6', 'G6']) synth.qin(bgm, { at: 12.0, note: n, dur: 1.6, gain: 0.08, bright: 1, vibrato: 0.15 });
  synth.qin(bgm, { at: 14.5, note: 'C3', dur: 0.9, gain: 0.2, bright: 0.5 });
  synth.qin(bgm, { at: 14.5, note: 'C6', dur: 0.9, gain: 0.1, bright: 1 });
  synth.knock(bgm, { at: 14.5, gain: 0.6, seed: 9 });
  synth.reverb(bgm, { mix: 0.14, size: 0.45 });
  synth.writeWav(bgm, out);
  return { grid };
}

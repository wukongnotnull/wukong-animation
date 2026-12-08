// 配乐：干净、匀速、略带机械感的短拨弦，C 大调，100 BPM（一拍 0.6 秒，半拍 0.3 秒正好一步）。
// 四段跟着画面走：墙（稀疏的单音）→ 楼梯（一步一个音、音阶上行）→ 骑行（八分音符的固定音型加低音）→ 出口（收在主和弦上）。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 100, meter: [4, 4], offset: 0, sections: [{ name: '墙', start: 0, end: 3.8 }, { name: '楼梯', start: 3.8, end: 7.8 }, { name: '骑行', start: 7.8, end: 11.4 }, { name: '出口', start: 11.4, end: duration }], hits: [{ name: '亮灯', at: 13.2 }] };
  const pluck = (at, note, gain = 0.14, dur = 0.32, pan = 0) => synth.qin(bgm, { at, note, dur, gain, bright: 0.9, vibrato: 0, pan });
  const bass = (at, note, dur = 0.5) => synth.qin(bgm, { at, note, dur, gain: 0.2, bright: 0.4, vibrato: 0 });
  // 墙：每翻开一块牌一个音，之后两拍一个低音
  ['C4', 'E4', 'G4', 'C5', 'E5'].forEach((n, i) => pluck(0.3 + i * 0.3, n, 0.13));
  for (let t = 1.8; t < 3.5; t += 0.6) { bass(t, 'C2'); pluck(t + 0.3, 'G4', 0.08); }
  // 楼梯：十二步，一步一个音；平地原地踏、上楼梯时一级一级升高
  ['C4', 'C4', 'D4', 'D4', 'E4', 'G4', 'A4', 'C5', 'D5', 'E5', 'E5', 'G5'].forEach((n, i) => { pluck(3.6 + i * 0.3, n, 0.13, 0.28, i % 2 ? 0.2 : -0.2); if (i % 2 === 0) bass(3.6 + i * 0.3, i < 4 ? 'C2' : i < 8 ? 'F2' : 'G2'); });
  // 形变：一串上行的快音
  ['G4', 'C5', 'E5', 'G5'].forEach((n, i) => pluck(7.2 + i * 0.15, n, 0.1, 0.2));
  // 骑行：八分音符的固定音型，低音每拍一下
  const riff = ['C5', 'G4', 'E5', 'G4', 'D5', 'G4', 'E5', 'G4'], roots = ['C2', 'C2', 'A1', 'A1', 'F2', 'F2'];
  for (let i = 0; i < 12; i++) { pluck(7.9 + i * 0.3, riff[i % 8], 0.12, 0.26, i % 2 ? 0.25 : -0.25); if (i % 2 === 0) bass(7.9 + i * 0.3, roots[i / 2]); }
  // 出口：下车两个音，形变一串下行，亮灯时落在主和弦上
  bass(11.5, 'G2', 0.8);
  ['G5', 'E5', 'C5', 'G4'].forEach((n, i) => pluck(11.8 + i * 0.15, n, 0.1, 0.2));
  bass(12.6, 'G2', 0.5);
  ['C3', 'G3', 'C4', 'E4', 'G4', 'C5'].forEach((n, i) => synth.qin(bgm, { at: 13.2 + i * 0.01, note: n, dur: 1.8, gain: 0.12, bright: 0.8, vibrato: 0 }));
  bass(13.2, 'C2', 1.6);
  synth.reverb(bgm, { mix: 0.12, size: 0.5 });
  synth.writeWav(bgm, out);
  return { grid };
}

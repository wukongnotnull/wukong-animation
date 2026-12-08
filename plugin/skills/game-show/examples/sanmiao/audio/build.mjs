// 音效：选项弹出的「叮」、倒计时每秒一声「嘀」（最后一秒更高）、锁定的「咔」、时间到的低音、
// 答对的上行和音、翻牌的连声「嗒」、彩带礼炮的「嘭」与沙沙飘落。时刻与 shots/common.js 一致。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  [4.0, 4.5, 5.0, 5.5, 6.0].forEach((at, i) => synth.qin(fx, { at, note: ['G5', 'A5', 'B5', 'C6', 'D6'][i], dur: 0.25, gain: 0.07, bright: 1, vibrato: 0, pan: -0.4 + i * 0.2 }));
  for (const [at, n] of [[6.5, 'A5'], [7.5, 'A5'], [8.5, 'A5'], [9.5, 'A6']]) synth.qin(fx, { at, note: n, dur: 0.18, gain: 0.08, bright: 1, vibrato: 0 });
  synth.knock(fx, { at: cues['锁定'][0], gain: 0.35, seed: 21 });
  synth.qin(fx, { at: cues['锁定'][0], note: 'E6', dur: 0.3, gain: 0.07, bright: 1, vibrato: 0 });
  synth.qin(fx, { at: cues['时间到'][0], note: 'C3', dur: 0.6, gain: 0.14, bright: 0.4, vibrato: 0 });
  for (const n of ['C5', 'E5', 'G5', 'C6']) synth.qin(fx, { at: cues['揭晓'][0] + 0.1, note: n, dur: 0.8, gain: 0.06, bright: 1, vibrato: 0.1 });
  for (let i = 0; i < 3; i++) synth.knock(fx, { at: cues['翻牌'][0] + i * 0.12 + 0.16, gain: 0.18, seed: 30 + i });
  synth.knock(fx, { at: cues['彩带'][0], gain: 0.7, seed: 41, pan: -0.5 });
  synth.knock(fx, { at: cues['彩带'][0] + 0.02, gain: 0.7, seed: 42, pan: 0.5 });
  synth.water(fx, { from: cues['彩带'][0], to: cues['彩带'][1] + 0.6, gain: 0.05, fade: 0.5, drops: 0, seed: 43 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

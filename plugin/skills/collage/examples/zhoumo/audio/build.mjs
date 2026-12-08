// 音效：纸片「啪」地贴上（一声闷的「笃」+ 一下纸响）、撕纸（一长段沙沙里夹着纤维断开的细碎声）、
// 胶带（短促的撕拉）、订书钉（两声脆响）、马克笔（很轻的擦纸声）。时刻与 shots/common.js 一致。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  const slap = (at, big, i) => {
    synth.knock(fx, { at, gain: big ? 0.32 : 0.18, seed: 60 + i, pan: (i % 5 - 2) * 0.15 });
    synth.water(fx, { from: at - 0.02, to: at + 0.12, gain: big ? 0.08 : 0.05, fade: 0.03, drops: 0, seed: 70 + i });
  };
  // 纸片贴上的时刻（落地在贴上进度的 60% 处，约 0.2 秒后）
  const slaps = [[0.3, 1], [0.55, 1], [0.85, 0], [1.15, 0], [4.65, 1], [4.7, 0], [4.95, 1], [5.25, 0], [5.45, 0], [5.7, 1], [5.95, 0], [6.2, 1], [6.45, 0], [6.7, 0], [6.9, 0], [7.1, 0], [7.3, 0]];
  slaps.forEach(([at, big], i) => slap(at + 0.2, big, i));
  // 撕纸
  const [t0, t1] = cues['撕'];
  synth.water(fx, { from: t0, to: t1, gain: 0.12, fade: 0.15, drops: 0, seed: 81 });
  for (let t = t0 + 0.05, i = 0; t < t1 - 0.2; t += 0.07 + (i % 3) * 0.02, i++) synth.knock(fx, { at: t, gain: 0.04, seed: 90 + i, pan: 0.3 });
  // 胶带
  for (const at of [2.4, 11.2, 11.45, 11.7]) { synth.water(fx, { from: at, to: at + 0.25, gain: 0.07, fade: 0.04, drops: 0, seed: Math.round(at * 10) }); synth.knock(fx, { at: at + 0.18, gain: 0.1, seed: Math.round(at * 7) }); }
  // 订书钉
  for (const at of [11.95, 12.1]) { synth.knock(fx, { at: at + 0.1, gain: 0.3, seed: 120 }); synth.qin(fx, { at: at + 0.1, note: 'E7', dur: 0.05, gain: 0.03, bright: 1, vibrato: 0 }); }
  // 马克笔
  for (const [a, b] of [[1.6, 2.2], [9.6, 10.2], [12.15, 12.93], [12.95, 13.3], [13.3, 14.35]]) synth.water(fx, { from: a, to: b, gain: 0.018, fade: 0.08, drops: 0, seed: Math.round(a * 13) });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

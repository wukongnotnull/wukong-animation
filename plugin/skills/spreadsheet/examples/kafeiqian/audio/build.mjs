// 音效：敲键（轻「嗒」）、鼠标点击、拖动填充时一行一声的上行小音、粘贴与双击填充的一串快音、
// 色阶染色的轻沙声与上行音、合计数字滚动、图表弹出。时刻与 shots/common.js 的时间表一致。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  const key = (at, i) => synth.knock(fx, { at, gain: 0.07, seed: 20 + i, pan: 0.15 });
  const click = (at, i) => { synth.knock(fx, { at, gain: 0.12, seed: 40 + i, pan: -0.1 }); synth.qin(fx, { at, note: 'E7', dur: 0.04, gain: 0.02, bright: 1, vibrato: 0 }); };
  // 敲字：与表格里的逐字敲入同一节奏
  const typing = [[0.75, 2, 6], [1.25, 2, 6], [1.75, 2, 6], [2.35, 2, 8], [6.15, 8, 8], [13.42, 2, 8], [13.9, 12, 16]];
  let n = 0;
  for (const [t0, len, cps] of typing) for (let i = 0; i < len; i++) key(t0 + i / cps, n++);
  for (const at of [1.15, 1.65, 2.2, 14.7]) key(at, n++); // Tab、回车
  [0.6, 3.0, 5.0, 6.0, 7.15, 7.7, 7.86, 9.6, 9.9, 10.72, 13.3, 13.8].forEach(click);
  // 拖动填充柄：每拖过 3 行一声，五声音阶上行
  const pent = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6', 'G6', 'A6'];
  for (let r = 2, j = 0; r <= 30; r += 3, j++) {
    const at = 3.05 + 1.25 * (Math.acos(1 - 2 * Math.min(1, (r - 1.5) / 30)) / Math.PI);
    synth.qin(fx, { at, note: pent[j % pent.length], dur: 0.18, gain: 0.05, bright: 0.95, vibrato: 0 });
  }
  // 粘贴、双击填充：一串很快的音
  const run = (at, step, len) => { for (let j = 0; j < len; j++) synth.qin(fx, { at: at + j * step, note: pent[j % pent.length], dur: 0.12, gain: 0.035, bright: 1, vibrato: 0, pan: -0.3 + j * 0.06 }); };
  run(cues['粘贴'][0], 0.04, 10);
  run(7.9, 0.07, 10);
  synth.qin(fx, { at: cues['回车'][0], note: 'G6', dur: 0.3, gain: 0.05, bright: 1, vibrato: 0 });
  // 色阶：轻沙声铺底，逐格染色时一串上行
  synth.water(fx, { from: cues['色阶'][0], to: cues['色阶'][1] + 0.3, gain: 0.03, fade: 0.3, drops: 0, seed: 11 });
  for (let j = 0; j < 8; j++) synth.qin(fx, { at: cues['色阶'][0] + j * 0.15, note: pent[j], dur: 0.2, gain: 0.03, bright: 0.9, vibrato: 0 });
  // 合计数字滚动：密集的轻「嗒」
  for (let t = cues['合计'][0], i = 0; t < cues['合计'][1]; t += 0.04, i++) synth.knock(fx, { at: t, gain: 0.03, seed: 80 + i });
  synth.qin(fx, { at: cues['合计'][1], note: 'C6', dur: 0.4, gain: 0.06, bright: 1, vibrato: 0 });
  synth.knock(fx, { at: cues['图表'][0], gain: 0.25, seed: 99 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

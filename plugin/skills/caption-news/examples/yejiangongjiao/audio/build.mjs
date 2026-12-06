// 音效：字幕块顶出的轻笃、公交车驶近的低鸣与刹车气声、线路点亮的三声叮、车门一声。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  // 字幕块顶出（每行一声）
  for (const at of [0.5, 0.78, 4.6, 4.88, 9.25, 12.2, 12.48]) synth.knock(fx, { at, gain: 0.12, seed: Math.round(at * 100) });
  // 公交车驶近：低通噪声渐强，到站时收住，接一声放气
  const stop = cues['进站'][0], r = synth.rng(11);
  let lp = 0;
  for (let i = Math.floor(4.0 * fx.sr); i < Math.floor((stop + 0.9) * fx.sr); i++) {
    const t = i / fx.sr;
    const rumble = Math.min(1, (t - 4.0) / 1.6) * Math.max(0, Math.min(1, (stop + 0.1 - t) / 0.5));
    const hiss = t > stop ? Math.exp(-(t - stop) * 5) : 0;
    const w = r() * 2 - 1;
    lp += (w - lp) * 0.012;
    const v = lp * rumble * 0.9 + w * hiss * 0.05;
    fx.L[i] += v * 0.8;
    fx.R[i] += v;
  }
  // 三条线路逐条点亮
  const [a, b] = cues['数字'];
  [a, (a + b) / 2, b].forEach((at, i) => synth.qin(fx, { at, note: ['D5', 'F#5', 'A5'][i], dur: 0.9, gain: 0.16, bright: 0.9, vibrato: 0 }));
  // 车门打开、关上
  synth.knock(fx, { at: 11.1, gain: 0.22, seed: 5 });
  synth.knock(fx, { at: 14.6, gain: 0.2, seed: 6 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

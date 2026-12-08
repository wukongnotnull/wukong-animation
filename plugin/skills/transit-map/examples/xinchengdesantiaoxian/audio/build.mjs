// 音效：底图铺开时一层很轻的纸面摩擦；每条线「开」出来时一道低低的行车声（随线路画完渐弱）；
// 站点出现时一串很轻的「嗒」；列车出发一声两音提示、每次换乘一声「叮」、到站一声三音提示。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration), sr = fx.sr;
  const add = (i, v, pan = 0) => { if (i >= 0 && i < fx.L.length) { fx.L[i] += v * (1 - pan); fx.R[i] += v * (1 + pan); } };
  const tone = (at, f, { len = 0.15, gain = 0.05, pan = 0 } = {}) => { const a = Math.floor(at * sr); for (let i = 0; i < len * sr; i++) { const x = i / (len * sr); add(a + i, Math.sin((2 * Math.PI * f * i) / sr) * Math.min(1, i / (0.004 * sr)) * Math.exp(-x * 4) * gain, pan); } };
  // 纸面：低通噪声
  { const [a, b] = cues['河'], r = synth.rng(4); let lp = 0; for (let i = Math.floor(a * sr); i < b * sr; i++) { const x = (i / sr - a) / (b - a); lp += ((r() * 2 - 1) - lp) * 0.08; add(i, lp * Math.sin(Math.PI * x) * 0.05); } }
  // 行车声：低频嗡鸣加轨缝的节奏
  const run = (name, seed, pan) => {
    const [a, b] = cues[name], r = synth.rng(seed); let lp = 0;
    for (let i = Math.floor(a * sr); i < b * sr; i++) {
      const t = i / sr - a, x = t / (b - a), env = Math.min(1, x * 6) * (1 - x) ** 0.8;
      lp += ((r() * 2 - 1) - lp) * 0.03;
      const clack = Math.exp(-((t * 4.2) % 1) * 30) * 0.5;
      add(i, (Math.sin(2 * Math.PI * 70 * t) * 0.5 + lp * 2) * env * 0.05 * (1 + clack), pan);
    }
  };
  run('一号线', 11, -0.2); run('二号线', 12, 0); run('三号线', 13, 0.2);
  // 站点：每条线画的过程中几声嗒
  for (const [name, n] of [['一号线', 10], ['二号线', 7], ['三号线', 8]]) { const [a, b] = cues[name]; for (let k = 0; k < n; k++) tone(a + ((b - a) * (k + 0.5)) / n, 1800 + k * 40, { len: 0.03, gain: 0.025, pan: -0.4 + (k / n) * 0.8 }); }
  // 行程
  const [g0] = cues['出发'], [a0] = cues['到站'];
  tone(g0, 660, { len: 0.2 }); tone(g0 + 0.15, 880, { len: 0.25 });
  tone(13.42, 1320, { len: 0.3, gain: 0.04 }); tone(14.4, 1320, { len: 0.3, gain: 0.04 }); // 两次换乘（中央广场、新港路）
  tone(a0, 880, { len: 0.25 }); tone(a0 + 0.14, 1100, { len: 0.25 }); tone(a0 + 0.28, 1320, { len: 0.4 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

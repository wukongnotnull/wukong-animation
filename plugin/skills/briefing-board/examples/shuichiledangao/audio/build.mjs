// 音效：每张卡钉上去时图钉按进软木的一声闷「笃」；红线拉出时一段细细的「嗖」（高通噪声，随拉线渐弱）；
// 红笔圈出猫时马克笔划过纸面的「沙」。房间里一层很轻的室内底噪。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration), sr = fx.sr;
  // 室内底噪：很低的低通噪声
  {
    const r = synth.rng(5);
    let a = 0;
    for (let i = 0; i < fx.L.length; i++) { const t = i / sr, f = Math.min(1, t / 0.8, (duration - t) / 1.2); a += ((r() * 2 - 1) - a) * 0.02; const v = a * 0.05 * f; fx.L[i] += v; fx.R[i] += v; }
  }
  // 图钉：每张卡落定时（钉卡区间的末端）一声
  const pins = [['钉现场', 0], ['钉便签', 0.3], ['钉猫', -0.4], ['钉小孩', 0], ['钉爸爸', 0.4], ['钉证物', -0.2]];
  pins.forEach(([name, pan], i) => { const [, b] = cues[name]; synth.knock(fx, { at: b, gain: 0.14, seed: 11 + i, pan }); });
  // 其余没有单独同步点的卡（标题、三张便签、时间条、平面图）
  [4.45, 6.2, 6.3, 6.5, 6.75, 7.05].forEach((at, i) => synth.knock(fx, { at, gain: 0.07, seed: 21 + i, pan: (i % 2 ? 0.3 : -0.3) }));
  // 拉线：高通噪声，起得快、随长度渐弱
  const zip = (at, len, seed, pan) => {
    const r = synth.rng(seed);
    let lp = 0, lo = 0;
    for (let i = Math.floor(at * sr); i < Math.floor((at + len) * sr) && i < fx.L.length; i++) {
      const x = (i / sr - at) / len, env = Math.min(1, x * 12) * (1 - x) ** 1.5;
      lp += ((r() * 2 - 1) - lp) * 0.6; lo += (lp - lo) * 0.15;
      const v = (lp - lo) * env * 0.08;
      fx.L[i] += v * (1 - pan); fx.R[i] += v * (1 + pan);
    }
  };
  const [l0] = cues['拉线'];
  [0, 0.3, 0.6].forEach((d, i) => zip(l0 + d, 0.55, 31 + i, [-0.4, 0, 0.4][i]));
  zip(cues['拉证物线'][0], 0.6, 41, -0.3);
  zip(cues['拉猫线'][0], 0.6, 42, -0.4);
  // 红笔圈：一段颗粒更粗的摩擦声
  {
    const [c0, c1] = cues['圈出'], r = synth.rng(51);
    let lp = 0;
    for (let i = Math.floor(c0 * sr); i < Math.floor(c1 * sr); i++) {
      const x = (i / sr - c0) / (c1 - c0), env = Math.sin(Math.PI * x) * (0.7 + 0.3 * Math.sin(x * 40));
      lp += ((r() * 2 - 1) - lp) * 0.3;
      const v = lp * env * 0.1;
      fx.L[i] += v * 1.2; fx.R[i] += v * 0.8;
    }
  }
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

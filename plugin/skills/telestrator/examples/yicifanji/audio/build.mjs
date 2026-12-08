// 环境声与音效：全片一层远处的看台人声（低通噪声，定格时压低），进球时人声涌起；
// 定格的「咔」、四道画线的「唰」（笔划过屏幕的短促高频噪声）、恢复播放的轻「呼」、射门的「砰」、球撞网的「噗」。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration), sr = fx.sr;
  const [f0] = cues['定格'], [p0] = cues['播放'], [g0] = cues['进球'];
  // 看台人声：两路低通噪声，缓慢起伏；定格时压到三成，进球后涌起再回落
  const r = synth.rng(7);
  let a = 0, b = 0, c = 0;
  for (let i = 0; i < fx.L.length; i++) {
    const t = i / sr, fade = Math.min(1, t / 0.8, (duration - t) / 1.2);
    const hush = 1 - 0.7 * Math.min(1, Math.max(0, (t - f0) / 0.4)) * (1 - Math.min(1, Math.max(0, (t - p0 + 0.2) / 0.6)));
    const roar = t > g0 ? 3.2 * Math.min(1, (t - g0) / 0.35) * Math.exp(-Math.max(0, t - g0 - 0.8) * 0.9) : 0;
    a += ((r() * 2 - 1) - a) * 0.035; b += ((r() * 2 - 1) - b) * 0.06; c += (a - c) * 0.2;
    const sway = 0.8 + 0.2 * Math.sin(t * 1.3) + 0.1 * Math.sin(t * 3.1);
    const v = (c * 0.9 + (b - c) * 0.35 * (1 + roar * 0.6)) * 0.22 * fade * sway * (hush + roar);
    fx.L[i] += v; fx.R[i] += v * (0.85 + 0.15 * Math.sin(t * 0.7));
  }
  // 笔划过屏幕：带通噪声，起音快、收得干净
  const swish = (at, len, seed, pan = 0) => {
    const rr = synth.rng(seed);
    let lp = 0, lo = 0;
    for (let i = Math.floor(at * sr); i < Math.floor((at + len) * sr) && i < fx.L.length; i++) {
      const x = (i / sr - at) / len, env = Math.sin(Math.PI * Math.min(1, x * 1.6)) ** 1.5 * (1 - x * 0.5);
      lp += ((rr() * 2 - 1) - lp) * 0.55; lo += (lp - lo) * 0.12;
      const v = (lp - lo) * env * 0.09;
      fx.L[i] += v * (1 - pan); fx.R[i] += v * (1 + pan);
    }
  };
  for (const [n, name] of ['圈出', '传球线', '跑位线', '空当'].entries()) {
    const [s0, s1] = cues[name];
    swish(s0, Math.min(0.7, s1 - s0), 41 + n, n % 2 ? 0.25 : -0.25);
  }
  swish(cues['跑位线'][0] + 0.7, 0.6, 47, 0.3);
  // 定格：一声干脆的咔嗒加一点高音
  synth.knock(fx, { at: f0, gain: 0.2, seed: 3 });
  synth.qin(fx, { at: f0 + 0.01, note: 'E6', dur: 0.4, gain: 0.05, bright: 1, vibrato: 0 });
  // 恢复播放：短促的由低到高的呼
  {
    const rr = synth.rng(53);
    let lp = 0;
    for (let i = Math.floor((p0 - 0.3) * sr); i < Math.floor((p0 + 0.35) * sr); i++) {
      const x = (i / sr - (p0 - 0.3)) / 0.65, env = Math.sin(Math.PI * x) ** 2;
      lp += ((rr() * 2 - 1) - lp) * (0.03 + 0.25 * x);
      fx.L[i] += lp * env * 0.35; fx.R[i] += lp * env * 0.35;
    }
  }
  // 射门与撞网
  const [s0] = cues['射门'];
  synth.knock(fx, { at: s0, gain: 0.26, seed: 5 });
  synth.knock(fx, { at: g0, gain: 0.14, seed: 9 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

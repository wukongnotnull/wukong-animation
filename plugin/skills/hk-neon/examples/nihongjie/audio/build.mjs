// 环境与音效：城市夜声（低通噪声）、招牌闪的「滋滋」、的士开过的「呼」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration), r = synth.rng(49), sr = fx.sr;
  let lp = 0, lp2 = 0;
  const buzz = (from, to, g) => { for (let i = Math.floor(from * sr); i < Math.floor(to * sr); i++) { const t = i / sr; const v = Math.sign(Math.sin(2 * Math.PI * 120 * t)) * g * (Math.floor(t * 24) % 3 ? 1 : 0.2); fx.L[i] += v; fx.R[i] += v; } };
  for (let i = 0; i < fx.L.length; i++) {
    const t = i / sr, env = Math.min(1, t / 1, (duration - t) / 1.5);
    lp += ((r() * 2 - 1) - lp) * 0.02; fx.L[i] += lp * 0.1 * env; fx.R[i] += lp * 0.09 * env;
    const car = Math.max(0, 1 - Math.abs(t - 5.9) / 1.4);
    if (car > 0) { lp2 += ((r() * 2 - 1) - lp2) * (0.04 + 0.12 * car); fx.L[i] += lp2 * 0.25 * car * (t < 5.9 ? 0.7 : 1); fx.R[i] += lp2 * 0.25 * car * (t < 5.9 ? 1 : 0.7); }
  }
  [0.5, 0.9, 1.3, 1.7, 2.1, 2.5, 2.9, 3.2].forEach((at) => buzz(at, at + 0.15, 0.012));
  buzz(8.2, 10.5, 0.01);
  synth.reverb(fx, { mix: 0.25 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

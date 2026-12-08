// 环境声：风。粉红噪声经两级低通，强弱随画面起伏——生长时一阵风从左扫到右（声像左→右），
// 推近时变细变近，山现时风被挡、低频更重，片名时渐弱收住。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration), sr = fx.sr, r = synth.rng(17);
  const [g0, g1] = cues['生长'], [m0] = cues['山现'];
  let b0 = 0, b1 = 0, b2 = 0, lp = 0, lp2 = 0;
  for (let i = 0; i < fx.L.length; i++) {
    const t = i / sr, w = r() * 2 - 1;
    b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913;
    const pink = (b0 + b1 + b2 + w * 0.1848) * 0.11;
    const heavy = t > m0 ? Math.min(1, (t - m0) / 2) : 0;
    lp += (pink - lp) * (0.05 + 0.04 * Math.sin(t * 0.9) - 0.02 * heavy); lp2 += (lp - lp2) * 0.3;
    const sweep = t >= g0 && t <= g1 + 1 ? Math.sin(Math.PI * Math.min(1, (t - g0) / (g1 + 1 - g0))) : 0;
    const env = Math.min(1, t / 0.8, (duration - t) / 2.2) * (0.5 + 0.5 * sweep + 0.25 * heavy) * (0.75 + 0.25 * Math.sin(t * 1.3) * Math.sin(t * 0.47));
    const pan = t <= g1 + 1 ? -0.7 + 1.4 * Math.min(1, Math.max(0, (t - g0) / (g1 + 1 - g0))) : 0.2 * Math.sin(t * 0.5);
    const v = lp2 * env * 0.9;
    fx.L[i] += v * (1 - pan * 0.6); fx.R[i] += v * (1 + pan * 0.6);
  }
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

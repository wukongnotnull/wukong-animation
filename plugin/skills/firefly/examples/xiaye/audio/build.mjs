// 环境声：夏夜草丛。很低的夜风底噪 + 稀疏的虫鸣（高频短促的颤音，声像散开），
// 光点越多虫鸣越密；同步闪烁时虫鸣也跟着波一齐响一下。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration), sr = fx.sr, r = synth.rng(29);
  const add = (i, v, pan) => { if (i >= 0 && i < fx.L.length) { fx.L[i] += v * (1 - pan); fx.R[i] += v * (1 + pan); } };
  let lp = 0, lp2 = 0;
  for (let i = 0; i < fx.L.length; i++) {
    const t = i / sr; lp += ((r() * 2 - 1) - lp) * 0.03; lp2 += (lp - lp2) * 0.2;
    add(i, lp2 * 0.05 * Math.min(1, t / 1.2, (duration - t) / 2), 0.15 * Math.sin(t * 0.3));
  }
  // 一声虫鸣：3–5 kHz 的短颤音（几次快速的振幅起伏）
  const chirp = (at, f, gain, pan) => {
    const a = Math.floor(at * sr), n = Math.floor(0.16 * sr);
    for (let i = 0; i < n; i++) { const t = i / sr, env = Math.sin(Math.PI * t / 0.16) * (0.5 + 0.5 * Math.sin(2 * Math.PI * 38 * t)); add(a + i, Math.sin(2 * Math.PI * f * t) * env * gain, pan); }
  };
  for (let t = 1.2; t < duration - 1.5; ) {
    const dense = 0.35 + 0.65 * Math.min(1, Math.max(0, (t - 3) / 5));
    chirp(t, 3600 + r() * 1400, 0.012 + r() * 0.01, r() * 1.4 - 0.7);
    t += (0.5 + r() * 1.1) / dense;
  }
  const [w0] = cues['同步'];
  [w0, w0 + 1.2].forEach((at) => { for (let k = 0; k < 6; k++) chirp(at + k * 0.09, 4200 + k * 120, 0.012, -0.6 + k * 0.24); });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

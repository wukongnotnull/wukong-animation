// 环境与音效：引擎（低频带谐波的嗡声，车近时强、远去时弱）、风、电线杆掠过的短「呼」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration), r = synth.rng(54), sr = fx.sr;
  let ph = 0, lp = 0;
  for (let i = 0; i < fx.L.length; i++) {
    const t = i / sr, near = Math.min(1, t / 4.4) * (t > 11.5 ? Math.max(0.1, 1 - (t - 11.5) / 3) : 1), f = 48 + 6 * near;
    ph = (ph + f / sr) % 1;
    const eng = (Math.sin(2 * Math.PI * ph) + 0.5 * Math.sin(4 * Math.PI * ph) + 0.25 * Math.sin(6 * Math.PI * ph)) * 0.05 * near;
    lp += ((r() * 2 - 1) - lp) * 0.015;
    const env = Math.min(1, t / 0.8, (duration - t) / 1.2);
    fx.L[i] += (eng + lp * 0.12) * env; fx.R[i] += (eng * 0.9 + lp * 0.12) * env;
  }
  for (let t = 4.6; t < 11.5; t += 22 / 24) { const a = Math.floor(t * sr); let p = 0; for (let i = 0; i < sr * 0.2; i++) { const x = r() * 2 - 1; p += (x - p) * 0.2; const e = Math.sin((i / (sr * 0.2)) * Math.PI); fx.L[a + i] += p * 0.08 * e; fx.R[a + i] += p * 0.04 * e; } }
  synth.reverb(fx, { mix: 0.15 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

// 音效：恒星升起的低频「嗡」、飞船掠过的「呼」、片名出现的低频「咚」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration), r = synth.rng(53), sr = fx.sr;
  let lp = 0;
  for (let i = Math.floor(3.6 * sr); i < Math.floor(9.5 * sr); i++) { const t = i / sr, k = (t - 3.6) / 5.9, env = Math.sin(k * Math.PI); const v = Math.sin(2 * Math.PI * (38 + 10 * k) * t) * 0.12 * env; fx.L[i] += v; fx.R[i] += v; }
  for (let i = Math.floor(9.0 * sr); i < Math.floor(12.0 * sr); i++) { const t = i / sr, k = (t - 9.0) / 3, env = Math.exp(-((k - 0.25) ** 2) / 0.02); lp += ((r() * 2 - 1) - lp) * (0.05 + 0.25 * env); fx.L[i] += lp * 0.35 * env * (1 - k); fx.R[i] += lp * 0.35 * env * k + lp * 0.1 * env; }
  for (let i = 0; i < sr * 1.5; i++) { const t = i / sr, a = Math.floor(12.1 * sr) + i; if (a >= fx.L.length) break; const v = Math.sin(2 * Math.PI * (55 - t * 20) * t) * Math.exp(-t * 3) * 0.35; fx.L[a] += v; fx.R[a] += v; }
  synth.reverb(fx, { mix: 0.35 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

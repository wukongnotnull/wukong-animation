// 音效：聚合时一道上扬的「呼」（滤波噪声，频率与音量慢慢升高）；点亮时一声清亮的「叮」加一层细碎的闪烁；
// 爆散时低频「嘭」加一道向外扩散的噪声；收拢成片名时一道下行的「呼」，落定时一声轻「叮」。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration), sr = fx.sr;
  const add = (i, v, pan = 0) => { if (i >= 0 && i < fx.L.length) { fx.L[i] += v * (1 - pan); fx.R[i] += v * (1 + pan); } };
  const whoosh = (at, len, seed, gain, up = true) => {
    const r = synth.rng(seed), a = Math.floor(at * sr); let lp = 0, lo = 0;
    for (let i = 0; i < len * sr; i++) { const x = i / (len * sr), c = up ? 0.02 + 0.3 * x * x : 0.32 - 0.3 * x; lp += ((r() * 2 - 1) - lp) * c; lo += (lp - lo) * 0.05; const env = up ? x * x * (1 - Math.max(0, (x - 0.92) / 0.08)) : Math.sin(Math.PI * x) ** 1.4; add(a + i, (lp - lo) * env * gain, Math.sin(x * 3) * 0.3); }
  };
  const ding = (at, f, gain, len = 1.6) => {
    const a = Math.floor(at * sr), n = Math.min(Math.floor(len * sr), fx.L.length - a);
    for (let i = 0; i < n; i++) {
      const t = i / sr, fade = Math.min(1, t / 0.003, (n - 1 - i) / (sr * 0.12));
      add(a + i, (Math.sin(2 * Math.PI * f * t) + 0.4 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * 6)) * Math.exp(-t * 2.4) * fade * gain);
    }
  };
  const [g0, g1] = cues['聚合'], [l0] = cues['点亮'], [b0] = cues['爆散'], [c0, c1] = cues['收拢'];
  whoosh(g0, g1 - g0 - 0.6, 3, 0.09);
  ding(l0 + 0.1, 1318.5, 0.05, 2.2);
  { const r = synth.rng(9); for (let k = 0; k < 24; k++) ding(l0 + 0.2 + r() * 1.1, 2600 + r() * 2400, 0.008, 0.4); }
  { const a = Math.floor(b0 * sr); for (let i = 0; i < 1.4 * sr; i++) { const t = i / sr; add(a + i, Math.sin(2 * Math.PI * (70 - 30 * Math.min(1, t / 0.8)) * t) * Math.exp(-t * 3.2) * Math.min(1, t / 0.005) * 0.22); } }
  whoosh(b0, 1.6, 5, 0.07, false);
  whoosh(c0, c1 - c0, 7, 0.06, false);
  ding(c1, 880, 0.04, 2.4);
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

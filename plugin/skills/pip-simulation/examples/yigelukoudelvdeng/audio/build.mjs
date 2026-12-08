// 音效：城市底噪（远处车流的低通噪声，放大到路口时略响）；小窗弹出是一声轻「嘟」，换位是一道上扬的「呼」；
// 绿灯一声提示音；车辆起步各一声很轻的低频「嗡」；12 张曲线卡依次弹出时一串小「嘀」，音高逐个升高。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration), sr = fx.sr;
  const add = (i, v, pan = 0) => { if (i >= 0 && i < fx.L.length) { fx.L[i] += v * (1 - pan); fx.R[i] += v * (1 + pan); } };
  const [z0] = cues['换位'], [b0] = cues['换回'];
  {
    const r = synth.rng(5); let a = 0, b = 0;
    for (let i = 0; i < fx.L.length; i++) {
      const t = i / sr, f = Math.min(1, t / 1, (duration - t) / 1.4), near = t > z0 && t < b0 ? 1.6 : 1;
      a += ((r() * 2 - 1) - a) * 0.02; b += ((r() * 2 - 1) - b) * 0.08;
      add(i, (a * 0.06 + (b - a) * 0.012) * f * near, Math.sin(t * 0.4) * 0.2);
    }
  }
  const tone = (at, f, { len = 0.12, gain = 0.05, pan = 0, f1 } = {}) => {
    const a = Math.floor(at * sr); let ph = 0;
    for (let i = 0; i < len * sr; i++) { const x = i / (len * sr), ff = f1 ? f + (f1 - f) * x : f; ph += (2 * Math.PI * ff) / sr; add(a + i, Math.sin(ph) * Math.min(1, i / (0.004 * sr)) * Math.exp(-x * 4) * gain, pan); }
  };
  const whoosh = (at, len, seed, gain = 0.07) => {
    const r = synth.rng(seed), a = Math.floor(at * sr); let lp = 0, lo = 0;
    for (let i = 0; i < len * sr; i++) { const x = i / (len * sr), c = 0.04 + 0.4 * x; lp += ((r() * 2 - 1) - lp) * c; lo += (lp - lo) * 0.06; add(a + i, (lp - lo) * Math.sin(Math.PI * x) ** 1.5 * gain); }
  };
  tone(cues['圈出'][0] + 0.1, 880, { gain: 0.04 });
  tone(cues['小窗1'][0] + 0.15, 660, { len: 0.18, gain: 0.05, pan: 0.4, f1: 990 });
  tone(cues['小窗2'][0] + 0.15, 740, { len: 0.18, gain: 0.05, pan: 0.4, f1: 1110 });
  whoosh(z0, cues['换位'][1] - z0, 21);
  whoosh(b0, cues['换回'][1] - b0, 22);
  tone(cues['绿灯'][0], 1320, { len: 0.25, gain: 0.05 }); tone(cues['绿灯'][0] + 0.12, 1760, { len: 0.3, gain: 0.04 });
  for (const [k, name] of ['起步1', '起步2', '起步3'].entries()) tone(cues[name][0], 110 + k * 6, { len: 0.6, gain: 0.06, f1: 160, pan: -0.2 * k });
  { const [a, b] = cues['曲线']; for (let n = 0; n < 12; n++) tone(a + ((b - a) * n) / 12 + 0.08, 880 * 2 ** (n / 12), { len: 0.08, gain: 0.03, pan: -0.5 + (n % 4) * 0.33 }); }
  tone(cues['收尾'][0] + 0.1, 587, { len: 0.5, gain: 0.04 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

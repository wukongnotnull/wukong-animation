// 环境与音效：海浪（低通噪声缓慢起伏），灯亮时一个极低的长音。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration), r = synth.rng(71), sr = fx.sr;
  let lp = 0;
  for (let i = 0; i < fx.L.length; i++) {
    const t = i / sr, swell = 0.5 + 0.5 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1.3), env = Math.min(1, t / 2.5, (duration - t) / 1.5) * (t > 7.5 && t < 11.5 ? 0.4 : 1);
    lp += ((r() * 2 - 1) - lp) * (0.01 + 0.03 * swell);
    fx.L[i] += lp * 0.25 * swell * env; fx.R[i] += lp * 0.22 * swell * env;
  }
  synth.qin(fx, { at: 12.3, note: 'D1', dur: 2.6, gain: 0.12, bright: 0.2, vibrato: 0.05 });
  synth.reverb(fx, { mix: 0.3 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

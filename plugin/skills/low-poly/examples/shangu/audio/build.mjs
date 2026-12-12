// 环境与音效：风（低通噪声缓慢起伏），鸟群飞过时两声鸟鸣。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration), r = synth.rng(40);
  let lp = 0;
  for (let i = 0; i < fx.L.length; i++) {
    const t = i / fx.sr, env = 0.5 + 0.5 * Math.sin(t * 0.7) * Math.sin(t * 0.31 + 1), fade = Math.min(1, t / 1.5, (duration - t) / 1.5);
    const boost = 1 + 0.6 * Math.max(0, 1 - Math.abs(t - 13) / 2);
    lp += ((r() * 2 - 1) - lp) * 0.02;
    fx.L[i] += lp * 0.12 * env * fade * boost; fx.R[i] += lp * 0.12 * env * fade * boost * 0.9;
  }
  for (const at of [8.4, 8.55, 9.2, 9.32]) synth.qin(fx, { at, note: 'A6', dur: 0.18, gain: 0.04, bright: 1, slide: 4, vibrato: 0 });
  synth.reverb(fx, { mix: 0.3 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

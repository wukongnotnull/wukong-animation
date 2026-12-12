// 环境与音效：城市底噪（低通噪声，傍晚减弱），火车经过的「叮叮」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration), r = synth.rng(120);
  let lp = 0;
  for (let i = 0; i < fx.L.length; i++) {
    const t = i / fx.sr, env = Math.min(1, t / 1.2, (duration - t) / 1.5) * (1 - 0.5 * Math.min(1, Math.max(0, (t - 11.5) / 2)));
    lp += ((r() * 2 - 1) - lp) * 0.03;
    fx.L[i] += lp * 0.1 * env; fx.R[i] += lp * 0.1 * env;
  }
  for (const at of [8.6, 8.9]) synth.qin(fx, { at, note: 'E6', dur: 0.4, gain: 0.05, bright: 1, vibrato: 0 });
  synth.reverb(fx, { mix: 0.2 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

// 音效：积木扣上的「咔」，点火与升空的「轰」（低通噪声渐强渐弱）。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration), r = synth.rng(63);
  const clicks = [0.66];
  for (let L = 0; L < 6; L++) for (let k = 0; k < 2; k++) clicks.push(0.9 + L * 0.45 + k * 0.18 + 0.42);
  clicks.push(3.6 + 0.42, 4.6 + 0.42, 5.6 + 0.42, 7.6 + 0.42, 7.9 + 0.42, 8.2 + 0.42, 8.5 + 0.42);
  clicks.forEach((at, i) => synth.knock(fx, { at, gain: 0.22, seed: i + 1, pan: ((i % 3) - 1) * 0.3 }));
  let lp = 0;
  for (let i = Math.floor(9.0 * fx.sr); i < fx.L.length; i++) {
    const t = i / fx.sr, env = Math.min(1, (t - 9.0) / 0.6) * (0.35 + 0.65 * Math.min(1, Math.max(0, (t - 11.4) / 0.5))) * Math.min(1, (duration - t) / 2.5);
    lp += ((r() * 2 - 1) - lp) * 0.06;
    fx.L[i] += lp * 0.3 * env; fx.R[i] += lp * 0.3 * env;
  }
  synth.reverb(fx, { mix: 0.15 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

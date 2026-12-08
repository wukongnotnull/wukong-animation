// 音效：开头一声轻响，变焦时一层随速度起伏的风声（拉得越快越响），停住时风声收掉。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration), sr = fx.sr, r = synth.rng(83);
  synth.knock(fx, { at: 0.6, gain: 0.08, seed: 5 });
  // 风声：白噪声经一阶低通，包络跟变焦速度走（0.8–14.2 秒，两端缓起缓收）
  let y = 0, y2 = 0;
  const a = 1 - Math.exp((-2 * Math.PI * 700) / sr), b = 1 - Math.exp((-2 * Math.PI * 160) / sr);
  for (let i = 0; i < fx.L.length; i++) {
    const t = i / sr, x = (t - 0.8) / 13.4, env = x <= 0 || x >= 1 ? 0 : Math.pow(Math.sin(Math.PI * x), 1.5);
    const n = r() * 2 - 1;
    y += a * (n - y); y2 += b * (y - y2);
    const v = (y - y2) * env * 0.18;
    fx.L[i] += v; fx.R[i] += v * 0.9;
  }
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

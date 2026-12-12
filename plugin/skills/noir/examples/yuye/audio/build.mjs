// 环境与音效：雨（高通噪声，持续）、路灯闪的「滋」、百叶窗打开的「咔哒」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration), r = synth.rng(48);
  let prev = 0;
  for (let i = 0; i < fx.L.length; i++) {
    const t = i / fx.sr, x = r() * 2 - 1, hp = x - prev; prev = x * 0.6;
    const env = Math.min(1, t / 1, (duration - t) / 1.5), buzz = (t > 1.2 && t < 1.32) || (t > 1.45 && t < 1.5) ? Math.sin(t * 2 * Math.PI * 120) * 0.06 : 0;
    fx.L[i] += hp * 0.07 * env + buzz; fx.R[i] += (r() * 2 - 1) * 0.04 * env + buzz;
  }
  synth.knock(fx, { at: 8.2, gain: 0.2, seed: 2 }); synth.knock(fx, { at: 8.32, gain: 0.12, seed: 3 });
  synth.reverb(fx, { mix: 0.25 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

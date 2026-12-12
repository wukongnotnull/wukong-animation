// 环境与音效：日光灯的嗡声（120Hz 与谐波，灯闪时断续）、灯闪的「滋啦」、闷闷的脚步。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration), r = synth.rng(108), sr = fx.sr;
  for (let i = 0; i < fx.L.length; i++) {
    const t = i / sr, ph = Math.floor((t - 8) * 15), flick = t > 9.0 && t < 10.4 ? [1, 0.2, 1, 1, 0.1, 0.1, 1, 0.3, 1, 1, 1, 0.2][((ph % 12) + 12) % 12] : 1;
    const hum = (Math.sin(2 * Math.PI * 120 * t) * 0.6 + Math.sin(2 * Math.PI * 240 * t) * 0.25 + Math.sin(2 * Math.PI * 360 * t) * 0.1) * 0.035 * flick;
    const env = Math.min(1, t / 0.3, (duration - t) / 1);
    const crackle = flick < 0.5 ? (r() * 2 - 1) * 0.08 : 0;
    fx.L[i] += (hum + crackle) * env; fx.R[i] += (hum * 0.95 + crackle) * env;
  }
  for (let t = 0.6; t < duration - 0.5; t += 0.78) synth.knock(fx, { at: t, gain: 0.08, seed: Math.floor(t * 10) });
  synth.reverb(fx, { mix: 0.3, size: 0.6 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

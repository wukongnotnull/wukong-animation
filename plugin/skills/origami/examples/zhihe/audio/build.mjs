// 音效：折纸的「沙」两声，纸鹤扇翅的轻「扑」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration), r = synth.rng(58);
  for (const at of [0.8, 2.4]) {
    const a = Math.floor(at * fx.sr), n = Math.floor(0.9 * fx.sr);
    let prev = 0;
    for (let i = 0; i < n; i++) { const x = r() * 2 - 1, hp = x - prev; prev = x; const env = Math.sin((i / n) * Math.PI) ** 3; fx.L[a + i] += hp * 0.05 * env; fx.R[a + i] += hp * 0.045 * env; }
  }
  for (let k = 0; k < 6; k++) synth.knock(fx, { at: 8.2 + k * 0.77, gain: 0.07, seed: k + 3 });
  synth.reverb(fx, { mix: 0.25 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

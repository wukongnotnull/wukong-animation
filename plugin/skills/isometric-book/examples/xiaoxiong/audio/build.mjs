// 音效：物件弹进来「啵」、台灯开关「咔」、翻书页「沙」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration), r = synth.rng(132);
  [1.9, 2.3, 2.7, 3.1, 3.5].forEach((at, i) => synth.qin(fx, { at: at + 0.05, note: ['E5', 'G5', 'A5', 'C6', 'E6'][i], dur: 0.25, gain: 0.06, bright: 1, vibrato: 0, slide: 3 }));
  synth.knock(fx, { at: 6.0, gain: 0.25, seed: 5 });
  const a = Math.floor(8.8 * fx.sr), n = Math.floor(0.5 * fx.sr);
  let prev = 0;
  for (let i = 0; i < n; i++) { const x = r() * 2 - 1, hp = x - prev; prev = x; const env = Math.sin((i / n) * Math.PI) ** 2; fx.L[a + i] += hp * 0.05 * env; fx.R[a + i] += hp * 0.04 * env; }
  synth.reverb(fx, { mix: 0.2 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

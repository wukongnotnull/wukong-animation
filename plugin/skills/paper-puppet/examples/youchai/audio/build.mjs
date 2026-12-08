// 音效：脚步的纸片轻响、信落进信箱一声。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  for (let t = 1.0; t < 8.2; t += 0.4) synth.knock(fx, { at: t, gain: 0.06, seed: Math.round(t * 10) });
  synth.knock(fx, { at: cues['投信'][1], gain: 0.3 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

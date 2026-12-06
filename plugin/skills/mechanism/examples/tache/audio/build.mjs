// 音效：踩下一声闷响；之后链条的轻"哒哒"（按牙盘转速）。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: cues['踩下'][0], gain: 0.4 });
  for (let t = 5.2; t < duration - 0.5; t += 0.32) synth.knock(fx, { at: t, gain: 0.05, seed: Math.round(t * 10) });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

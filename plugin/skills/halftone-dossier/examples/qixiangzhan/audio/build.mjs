// 音效：打字机嗒嗒（与打字同步）、盖章一声。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  for (let t = 8.0; t < 10.0; t += 0.085) synth.knock(fx, { at: t, gain: 0.08, seed: Math.round(t * 100) });
  synth.knock(fx, { at: cues['盖章'][0], gain: 0.5 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

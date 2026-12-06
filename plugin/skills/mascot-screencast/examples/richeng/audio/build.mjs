// 音效：按键的轻嗒、打字嗒嗒、完成叮。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: cues['按下'][0], gain: 0.25 });
  for (let t = 8.3; t < 10.1; t += 0.18) synth.knock(fx, { at: t, gain: 0.07, seed: Math.round(t * 100) });
  synth.knock(fx, { at: cues['保存'][0], gain: 0.25 });
  ['A5', 'D6'].forEach((n, k) => synth.qin(fx, { at: 12.0 + k * 0.1, note: n, dur: 0.4, gain: 0.12, bright: 1 }));
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

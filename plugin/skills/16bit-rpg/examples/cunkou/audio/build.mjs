// 音效：对话逐字的轻嘀、开箱一声。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  for (let t = 7.8; t < 10.5; t += 0.09) synth.qin(fx, { at: t, note: 'C6', dur: 0.04, gain: 0.04, bright: 1 });
  synth.knock(fx, { at: cues['开箱'][0], gain: 0.3 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

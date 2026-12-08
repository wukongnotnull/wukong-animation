// 音效：金属滴冒出的轻响、两滴相融的一声低"咚"。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  for (let i = 0; i < 7; i++) synth.qin(fx, { at: 0.4 + i * 0.3, note: ['D6', 'F6', 'A6', 'C7', 'A6', 'F6', 'D7'][i], dur: 0.25, gain: 0.04, bright: 1 });
  synth.knock(fx, { at: cues['相融'][0], gain: 0.22 });
  synth.reverb(fx, { mix: 0.35 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

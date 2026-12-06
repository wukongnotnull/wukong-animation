// 音效：跳跃、顶块、金币。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  synth.qin(fx, { at: 6.1, note: 'A5', dur: 0.2, gain: 0.12, bright: 1 });
  synth.knock(fx, { at: cues['顶块'][0], gain: 0.35 });
  synth.qin(fx, { at: cues['顶块'][0] + 0.05, note: 'B5', dur: 0.1, gain: 0.14, bright: 1 });
  synth.qin(fx, { at: cues['顶块'][0] + 0.15, note: 'E6', dur: 0.4, gain: 0.14, bright: 1 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

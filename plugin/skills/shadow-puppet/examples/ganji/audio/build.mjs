// 音效：鸡扑腾（翅膀密拍、几声短促的咯咯）、作揖时板子一响。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  const [a, b] = cues['扑腾'];
  for (let t = a; t < b; t += 0.055) synth.knock(fx, { at: t, gain: 0.06 + 0.04 * Math.sin(t * 13) ** 2, seed: Math.round(t * 100), pan: -0.3 });
  [a + 0.1, a + 0.45, a + 0.7].forEach((t, i) => synth.qin(fx, { at: t, note: ['A5', 'C6', 'A5'][i], dur: 0.18, gain: 0.12, bright: 1, vibrato: 0, slide: 3, pan: -0.3 }));
  synth.knock(fx, { at: cues['作揖'][0], gain: 0.5 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

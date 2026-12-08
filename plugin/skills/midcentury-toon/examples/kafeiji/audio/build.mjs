// 音效：按钮咔哒、机器咕嘟抖动（密集轻敲）、滴答、闪光叮。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: cues['按钮'][0], gain: 0.45, pan: 0.2 });
  for (let t = cues['按钮'][1]; t < 7.1; t += 0.067) synth.knock(fx, { at: t, gain: 0.05 + 0.03 * ((t * 15) % 2 > 1 ? 1 : 0), seed: Math.round(t * 100), pan: 0.3 });
  for (let t = 7.7; t < 9.4; t += 0.21) synth.qin(fx, { at: t, note: 'A5', dur: 0.12, gain: 0.07, bright: 1, vibrato: 0, slide: -2 });
  synth.qin(fx, { at: cues['闪光'][0], note: 'E6', dur: 0.8, gain: 0.12, bright: 1, vibrato: 0.2 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

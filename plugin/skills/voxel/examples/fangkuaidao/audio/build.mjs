// 音效：方块按层落地的轻「嗒」，灯塔亮灯与片名到位的「叮」。
export default async function ({ synth, duration, outDir }) {
  const fx = synth.buffer(duration);
  for (let k = 0; k < 10; k++) synth.knock(fx, { at: 1.0 + k * 0.32, gain: 0.12, seed: k + 1, pan: (k % 3 - 1) * 0.3 });
  for (let k = 0; k < 6; k++) synth.knock(fx, { at: 4.9 + k * 0.22, gain: 0.08, seed: 20 + k });
  synth.qin(fx, { at: 10.5, note: 'D6', dur: 1.2, gain: 0.08, bright: 1 });
  synth.qin(fx, { at: 13.2, note: 'G6', dur: 1.2, gain: 0.07, bright: 1 });
  synth.reverb(fx, { mix: 0.2 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

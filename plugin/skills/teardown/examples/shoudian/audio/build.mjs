// 音效：零件拉开时几声轻"咔"，编号出现时轻嗒。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  const [a, b] = cues['拆开'];
  for (let i = 0; i < 5; i++) synth.knock(fx, { at: a + ((b - a) * i) / 5, gain: 0.18, seed: i + 1 });
  for (const at of [8.2, 8.6, 9.0, 9.4, 11.6, 11.9, 12.2, 12.5]) synth.knock(fx, { at, gain: 0.1, seed: Math.round(at * 10) });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

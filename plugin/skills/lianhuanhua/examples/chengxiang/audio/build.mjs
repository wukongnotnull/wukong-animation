// 音效：三次翻页的纸声（短促的沙沙），第三页水声铺底。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  for (const id of ['翻页一', '翻页二', '翻页三']) synth.water(fx, { from: cues[id][0], to: cues[id][1], gain: 0.12 });
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 4.4, to: 11, gain: 0.04 });
  return [
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
  ];
}

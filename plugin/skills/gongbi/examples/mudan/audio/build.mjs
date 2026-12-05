// 音效：落印一声"笃"，与印章的声音同步点共用。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: cues['落印'][0], gain: 0.55 });
  synth.reverb(fx, { mix: 0.2 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

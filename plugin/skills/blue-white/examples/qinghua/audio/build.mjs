// 音效：款识落定时一声轻叩（瓷器的短促清响，用高频的笃代替）。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: cues['款识'][0], gain: 0.35 });
  synth.reverb(fx, { mix: 0.3 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

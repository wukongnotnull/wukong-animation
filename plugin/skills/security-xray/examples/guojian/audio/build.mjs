// 音效：传送带的低鸣、告警的双音、通过的"叮"。
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: 3.2, gain: 0.05 });
  const fx = synth.buffer(duration);
  for (let k = 0; k < 3; k++) { synth.qin(fx, { at: cues['告警'][0] + k * 0.26, note: 'B5', dur: 0.12, gain: 0.08, bright: 1 }); synth.qin(fx, { at: cues['告警'][0] + k * 0.26 + 0.13, note: 'F5', dur: 0.12, gain: 0.08, bright: 1 }); }
  synth.qin(fx, { at: cues['通过'][0], note: 'C6', dur: 0.4, gain: 0.08, bright: 1 });
  synth.qin(fx, { at: cues['通过'][0] + 0.12, note: 'G6', dur: 0.6, gain: 0.08, bright: 1 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

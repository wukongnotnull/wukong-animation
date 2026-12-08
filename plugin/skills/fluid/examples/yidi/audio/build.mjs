// 环境声：很轻的水声；音效：三滴颜料入水的"咚"。
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.035 });
  const fx = synth.buffer(duration);
  [['靛蓝', 'G5'], ['朱红', 'B5'], ['金黄', 'D6']].forEach(([id, n]) => { synth.knock(fx, { at: cues[id][0], gain: 0.16 }); synth.qin(fx, { at: cues[id][0] + 0.03, note: n, dur: 0.6, gain: 0.06, bright: 0.9 }); });
  synth.reverb(fx, { mix: 0.3 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

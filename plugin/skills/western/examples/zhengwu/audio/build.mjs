// 环境声：荒漠的风（压低的流水声，几乎无水滴）；音效：正午钟声（非谐分音的铜钟，直接写进 synth.buffer）。
function bell(buf, { at, gain = 0.2, f = 220 }) {
  const sr = buf.sr, s0 = Math.floor(at * sr), n = Math.floor(3.2 * sr);
  const parts = [[0.5, 1, 1.2], [1, 0.8, 2], [1.19, 0.5, 2.6], [1.56, 0.35, 3.4], [2, 0.3, 4], [2.74, 0.18, 5.5]];
  for (let i = 0; i < n && s0 + i < buf.L.length; i++) {
    const t = i / sr;
    let v = 0;
    for (const [m, a, d] of parts) v += a * Math.sin(2 * Math.PI * f * m * t) * Math.exp(-t * d);
    v *= Math.min(1, t / 0.003) * gain * 0.3;
    buf.L[s0 + i] += v;
    buf.R[s0 + i] += v;
  }
}
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.05, drops: 0, seed: 11 });
  const fx = synth.buffer(duration);
  bell(fx, { at: cues['正午'][0], gain: 0.22, f: 196 });
  synth.reverb(fx, { mix: 0.35, size: 0.9 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

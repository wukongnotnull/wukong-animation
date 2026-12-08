// 音效：金箔贴上时细碎的金属微响（高频正弦短音，带种子的音高）；高光扫过整页时一串上行的细响。
// synth 没有金属音色，这里用几个衰减的正弦泛音直接合成。
function chime(buf, { at, freq, dur = 1.2, gain = 0.05, pan = 0 }) {
  const sr = buf.sr, i0 = Math.floor(at * sr), n = Math.floor(dur * sr), parts = [[1, 1], [2.76, 0.4], [5.4, 0.18]];
  for (let k = 0; k < n && i0 + k < buf.L.length; k++) {
    const t = k / sr, env = Math.min(1, t / 0.004) * Math.exp(-t * 5);
    let v = 0;
    for (const [m, a] of parts) v += Math.sin(2 * Math.PI * freq * m * t) * a * Math.exp(-t * m * 1.5);
    v *= env * gain;
    buf.L[i0 + k] += v * (1 - pan * 0.5);
    buf.R[i0 + k] += v * (1 + pan * 0.5);
  }
}
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  const r = synth.rng(99);
  const scale = [1174.7, 1318.5, 1396.9, 1568, 1760, 1975.5, 2093];
  // 首字贴金 1.5–2.6s、边框贴金 4.3–5.3s、画心贴金 9.5–10.4s：每片一声
  for (const [a, b] of [[1.5, 2.6], [4.3, 5.3], [9.5, 10.4]]) for (let t = a; t < b; t += 0.12 + r() * 0.1) chime(fx, { at: t, freq: scale[Math.floor(r() * scale.length)], dur: 0.9, gain: 0.035, pan: r() * 1.2 - 0.6 });
  // 高光扫过：一串上行
  const [s0, s1] = cues['高光'];
  for (let i = 0; i < 14; i++) chime(fx, { at: s0 + ((s1 - s0) * i) / 14, freq: scale[i % 7] * (i >= 7 ? 2 : 1), dur: 1.4, gain: 0.03, pan: -0.6 + (1.2 * i) / 13 });
  synth.reverb(fx, { mix: 0.35, size: 0.85 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

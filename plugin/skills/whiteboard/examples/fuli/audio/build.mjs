// 音效：白板笔在板面上的沙沙与短促的吱声（只在书写时段）、板擦擦过的一阵摩擦、换笔时笔帽的轻嗒、便签磁铁贴上的一声。
// 吱声是几毫秒到一百多毫秒的高频正弦扫频，直接写进 synth.buffer。
function squeak(buf, { at, dur = 0.09, f = 2600, gain = 0.02, pan = 0 }) {
  const sr = buf.sr, n = Math.floor(dur * sr), s0 = Math.floor(at * sr);
  let ph = 0;
  for (let i = 0; i < n && s0 + i < buf.L.length; i++) {
    const t = i / sr, k = t / dur;
    ph += (2 * Math.PI * f * (1 + 0.18 * k + 0.03 * Math.sin(2 * Math.PI * 38 * t))) / sr;
    const env = Math.sin(Math.PI * k) ** 2;
    const v = Math.sin(ph) * env * gain;
    buf.L[s0 + i] += v * (1 - pan) * 0.7;
    buf.R[s0 + i] += v * (1 + pan) * 0.7;
  }
}
export default async function ({ synth, duration, outDir, cues }) {
  const rub = synth.buffer(duration);
  const writing = [[0.15, 2.4], [3.85, 4.65], [5.5, 10.2], [11.15, 15.25], [16.35, 18.05]];
  writing.forEach(([from, to], i) => synth.water(rub, { from, to, gain: 0.02, fade: 0.2, drops: 0, seed: 20 + i }));
  synth.water(rub, { from: cues['擦'][0], to: cues['擦'][1] + 0.05, gain: 0.07, fade: 0.08, drops: 0, seed: 40 });
  const fx = synth.buffer(duration);
  [0.7, 1.05, 2.0, 3.9, 5.55, 6.7, 7.9, 9.0, 11.3, 13.0, 13.3, 17.1, 17.55].forEach((at, i) => squeak(fx, { at, dur: 0.05 + (i % 3) * 0.03, f: 2300 + (i % 4) * 260, gain: 0.018, pan: (i % 3) * 0.3 - 0.3 }));
  [0.1, 1.95, 3.8, 5.45, 11.1, 16.25].forEach((at, i) => synth.knock(fx, { at, gain: 0.05, seed: i + 7, pan: 0.2 }));
  synth.knock(fx, { at: cues['结论'][0], gain: 0.08, seed: 30 });
  synth.knock(fx, { at: cues['便签'][0] + 0.2, gain: 0.16, seed: 31 });
  return [
    { file: synth.writeWav(rub, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

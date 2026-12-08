// 音效：面板展开的短促提示音、雷达发现目标的回声、锁定框每收紧一级一声、锁定确认的双音、
// 故障的数字噪声、面板收起的下行提示音。环境声：极轻的电子底噪。
function beep(buf, { at, f, dur = 0.08, gain = 0.04, pan = 0, f1 }) {
  const sr = buf.sr, a = Math.floor(at * sr);
  let ph = 0;
  for (let i = 0; i < dur * sr && a + i < buf.L.length; i++) {
    const t = i / sr, ff = f1 ? f * Math.pow(f1 / f, t / dur) : f;
    ph += (2 * Math.PI * ff) / sr;
    const v = Math.sin(ph) * gain * Math.min(1, t / 0.003) * Math.min(1, (dur - t) / 0.01);
    buf.L[a + i] += v * (1 - pan) * 0.7; buf.R[a + i] += v * (1 + pan) * 0.7;
  }
}
function noise(buf, { from, to, gain = 0.03, seed = 3 }) {
  const sr = buf.sr;
  let x = seed * 7919 + 1;
  for (let i = Math.floor(from * sr); i < to * sr && i < buf.L.length; i++) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    const t = i / sr, gate = Math.sin(t * 2 * Math.PI * 23) > -0.2 ? 1 : 0.2;
    const v = ((x / 0x7fffffff) * 2 - 1) * gain * gate;
    buf.L[i] += v; buf.R[i] += v * 0.8;
  }
}
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  for (let i = 0; i < amb.L.length; i++) { const t = i / amb.sr, v = Math.sin(2 * Math.PI * 55 * t) * 0.006 * Math.min(1, t / 1, (duration - t) / 1); amb.L[i] += v; amb.R[i] += v; }
  const fx = synth.buffer(duration);
  [0.4, 0.8, 1.2, 1.6, 2.0].forEach((at, i) => { beep(fx, { at, f: 1400 + i * 120, dur: 0.05, gain: 0.035, pan: [-0.6, 0.6, -0.6, 0.6, 0][i] }); beep(fx, { at: at + 0.07, f: 2100 + i * 120, dur: 0.04, gain: 0.025, pan: [-0.6, 0.6, -0.6, 0.6, 0][i] }); });
  beep(fx, { at: cues['发现'][0], f: 1046.5, dur: 0.5, gain: 0.04, pan: -0.5 });
  [8.6, 9.0, 9.4].forEach((at, i) => beep(fx, { at, f: 880 + i * 220, dur: 0.07, gain: 0.04 }));
  beep(fx, { at: cues['锁定'][0], f: 1760, dur: 0.12, gain: 0.05 });
  beep(fx, { at: cues['锁定'][0] + 0.14, f: 2349, dur: 0.18, gain: 0.045 });
  noise(fx, { from: cues['故障'][0], to: cues['故障'][1], gain: 0.03 });
  [0, 1, 2, 3, 4].forEach((i) => beep(fx, { at: cues['收起'][0] + i * 0.12, f: 1800 - i * 220, dur: 0.05, gain: 0.03 }));
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

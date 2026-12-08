// 环境声：通电后变压器与灯管的电流嗡声（100 Hz 及谐波，随点亮的灯管增多而略增）、远处夜风底噪；
// 音效：每段灯管点亮时一声"嗒"加短促的电弧滋声，「业」字接触不良时两下噼啪。
function hum(buf, { from, steps, gain = 0.012 }) {
  const sr = buf.sr;
  for (let i = Math.floor(from * sr); i < buf.L.length; i++) {
    const t = i / sr;
    let lvl = 0.35;
    for (const s of steps) if (t > s) lvl += 0.13;
    const env = Math.min(1, (t - from) / 0.6, (buf.seconds - t) / 1.2);
    const v = (Math.sin(2 * Math.PI * 100 * t) + 0.45 * Math.sin(2 * Math.PI * 200 * t) + 0.18 * Math.sin(2 * Math.PI * 300 * t + 0.7)) * gain * lvl * env * (0.92 + 0.08 * Math.sin(2 * Math.PI * 0.6 * t));
    buf.L[i] += v; buf.R[i] += v * 0.95;
  }
}
/** 电弧滋声：短促的带噪嗡声。 */
function zap(buf, { at, dur = 0.12, gain = 0.05, seed = 1, pan = 0 }) {
  const sr = buf.sr, a = Math.floor(at * sr);
  let x = seed * 9301 + 49297;
  for (let i = 0; i < dur * sr && a + i < buf.L.length; i++) {
    const t = i / sr;
    x = (x * 9301 + 49297) % 233280;
    const noise = x / 233280 * 2 - 1;
    const v = (noise * 0.6 + Math.sign(Math.sin(2 * Math.PI * 100 * t)) * 0.4) * Math.exp(-t * 18) * gain;
    buf.L[a + i] += v * (1 - pan) * 0.7; buf.R[a + i] += v * (1 + pan) * 0.7;
  }
}
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.01, drops: 0.9, seed: 4 });
  const steps = [4.5, 4.95, 6.35, 8.3, 8.6, 8.9, 9.2, 9.6, 10.0, 10.3, 12.3, 12.6, 13.2];
  hum(amb, { from: cues['通电'][0], steps });
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: cues['通电'][0], gain: 0.12, seed: 2, pan: -0.6 });
  steps.forEach((at, i) => { synth.knock(fx, { at, gain: 0.05, seed: 10 + i }); zap(fx, { at, gain: 0.035, seed: 20 + i, pan: (i % 3 - 1) * 0.3 }); });
  for (const at of [5.5, 5.82, 6.1]) zap(fx, { at, dur: 0.08, gain: 0.05, seed: Math.round(at * 10), pan: 0.15 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

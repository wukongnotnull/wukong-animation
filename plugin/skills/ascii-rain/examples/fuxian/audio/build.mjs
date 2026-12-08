// 环境声：极轻的数字底噪（低通噪声）；音效：钥匙成形时一声低沉的「咚」、散开时一串很轻的碎响。
function hiss(buf, { gain = 0.01, seed = 3 }, rng) {
  const r = rng(seed), a = 1 - Math.exp((-2 * Math.PI * 1800) / buf.sr);
  let y = 0;
  for (let i = 0; i < buf.L.length; i++) {
    const t = i / buf.sr, env = Math.min(1, t / 1.5, (buf.seconds - t) / 1.5);
    y += a * (r() * 2 - 1 - y);
    buf.L[i] += y * gain * env; buf.R[i] += y * gain * env * 0.9;
  }
}
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  hiss(amb, { gain: 0.05 }, synth.rng);
  const fx = synth.buffer(duration);
  synth.knock(fx, { at: cues['钥匙'][1], gain: 0.35, seed: 4 });
  for (let k = 0; k < 9; k++) synth.knock(fx, { at: cues['散开'][0] + k * 0.11, gain: 0.04, seed: 20 + k, pan: -0.6 + k * 0.15 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

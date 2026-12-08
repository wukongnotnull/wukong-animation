// 环境声：很轻的流水；音效：色版刷印时的纸面摩擦（低通噪声的一抹）、题签落下与盖印的「笃」。
function rub(buf, { at, len = 0.5, gain = 0.03, seed = 1 }, rng) {
  const r = rng(seed), sr = buf.sr, s0 = Math.floor(at * sr), a = 1 - Math.exp((-2 * Math.PI * 900) / sr);
  let y = 0;
  for (let i = 0; i < len * sr && s0 + i < buf.L.length; i++) {
    const t = i / sr, env = Math.sin(Math.PI * t / len) ** 2;
    y += a * (r() * 2 - 1 - y);
    buf.L[s0 + i] += y * env * gain; buf.R[s0 + i] += y * env * gain * 0.85;
  }
}
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.05, drops: 0.3, seed: 5 });
  const fx = synth.buffer(duration);
  // 色版刷印（与 s02 各色版的刷出同步：本镜 4.0s 起）
  [0.1, 0.45, 0.8, 1.15, 1.5, 1.6].forEach((t, i) => rub(fx, { at: 4.0 + t, len: 0.6, gain: 0.12, seed: 10 + i }, synth.rng));
  synth.knock(fx, { at: cues['题签'][0], gain: 0.18, seed: 3 });
  synth.knock(fx, { at: cues['印章'][0], gain: 0.4, seed: 4 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

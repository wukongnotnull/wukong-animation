// 环境声：仪器的低频嗡声与极轻的底噪；音效：旋钮转动的咔哒、每加一个谐波一声轻响。
function hum(buf, { gain = 0.01 }) {
  for (let i = 0; i < buf.L.length; i++) {
    const t = i / buf.sr, v = (Math.sin(2 * Math.PI * 100 * t) + 0.3 * Math.sin(2 * Math.PI * 200 * t)) * gain * Math.min(1, t / 0.8, (buf.seconds - t) / 0.8);
    buf.L[i] += v; buf.R[i] += v;
  }
}
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  hum(amb, { gain: 0.008 });
  synth.water(amb, { from: 0, to: duration, gain: 0.012, drops: 0, seed: 3 });
  const fx = synth.buffer(duration);
  for (const name of ['一比二', '二比三']) for (let k = 0; k < 4; k++) synth.knock(fx, { at: cues[name][0] + k * 0.12, gain: 0.05, seed: 10 + k, pan: -0.3 });
  for (let i = 0; i < 12; i++) synth.knock(fx, { at: cues['谐波'][0] + i * 0.26, gain: 0.035, seed: 30 + i, pan: 0.2 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

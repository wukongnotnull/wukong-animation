// 音效：每一笔落纸时很轻的纸面摩擦声（低通噪声，随笔画的书写区间起落），印章落下的「笃」。
function rub(buf, { from, to, gain = 0.05, seed = 1, cut = 1400 }, rng) {
  const r = rng(seed), sr = buf.sr, a = 1 - Math.exp((-2 * Math.PI * cut) / sr), len = to - from;
  let y = 0;
  for (let i = Math.floor(from * sr); i < Math.min(buf.L.length, to * sr); i++) {
    const t = i / sr - from, env = Math.min(1, t / 0.04) * Math.min(1, (len - t) / 0.08) * (0.7 + 0.3 * Math.sin(t * 23));
    y += a * (r() * 2 - 1 - y);
    buf.L[i] += y * env * gain; buf.R[i] += y * env * gain * 0.9;
  }
}
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  ['笔1', '笔2', '笔3', '笔4', '笔5', '笔6', '笔7', '笔8'].forEach((name, i) => rub(fx, { from: cues[name][0], to: cues[name][1], gain: name === '笔8' ? 0.11 : 0.08, seed: 10 + i }, synth.rng));
  rub(fx, { from: cues['落款'][0], to: cues['落款'][1], gain: 0.04, seed: 30, cut: 2200 }, synth.rng);
  synth.knock(fx, { at: cues['印章'][0], gain: 0.4, seed: 4 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

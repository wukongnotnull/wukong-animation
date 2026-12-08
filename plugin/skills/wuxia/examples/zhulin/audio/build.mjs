// 环境声：竹林里的风（压低的流水声，无水滴）。
// 音效：出鞘的金属轻鸣、出招的破风声、慢动作里拉长的剑啸、落地、竹子断裂与倒下、收剑入鞘。均为合成。
function noiseSweep(buf, { at, dur, gain = 0.2, f0 = 400, f1 = 2400, seed = 3 }) {
  const sr = buf.sr, s0 = Math.floor(at * sr), n = Math.floor(dur * sr);
  let a = seed >>> 0, lp = 0, hp = 0, prev = 0;
  const rnd = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  for (let i = 0; i < n && s0 + i < buf.L.length; i++) {
    const k = i / n, f = f0 + (f1 - f0) * k, c = Math.min(0.99, (2 * Math.PI * f) / sr);
    const w = rnd() * 2 - 1;
    lp += (w - lp) * c;
    hp = lp - prev; prev = lp;
    const env = Math.sin(Math.PI * Math.min(1, k * 1.15)) ** 2;
    const v = (lp * 0.6 + hp * 2) * env * gain;
    buf.L[s0 + i] += v; buf.R[s0 + i] += v;
  }
}
function ring(buf, { at, gain = 0.1, f = 2400, dur = 1.6 }) {
  const sr = buf.sr, s0 = Math.floor(at * sr), n = Math.floor(dur * sr);
  const parts = [[1, 1, 2.2], [1.47, 0.6, 3], [2.09, 0.4, 4], [2.76, 0.25, 5.5]];
  for (let i = 0; i < n && s0 + i < buf.L.length; i++) {
    const t = i / sr;
    let v = 0;
    for (const [m, amp, d] of parts) v += amp * Math.sin(2 * Math.PI * f * m * t * (1 + 0.002 * Math.sin(2 * Math.PI * 5 * t))) * Math.exp(-t * d);
    v *= Math.min(1, t / 0.004) * gain * 0.3;
    buf.L[s0 + i] += v; buf.R[s0 + i] += v;
  }
}
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  synth.water(amb, { from: 0, to: duration, gain: 0.06, drops: 0, seed: 21 });
  const fx = synth.buffer(duration);
  const push = cues['出鞘'][0], strike = cues['出招'][0], land = cues['落地'][0], crack = cues['竹断'][0], sheath = cues['收剑'][0];
  noiseSweep(fx, { at: push - 0.02, dur: 0.22, gain: 0.08, f0: 2000, f1: 5000, seed: 5 });
  ring(fx, { at: push + 0.12, gain: 0.07, f: 2600, dur: 1.4 });
  noiseSweep(fx, { at: strike - 0.05, dur: 0.35, gain: 0.22, f0: 300, f1: 2600, seed: 7 });
  noiseSweep(fx, { at: strike + 0.6, dur: 2.6, gain: 0.12, f0: 220, f1: 900, seed: 9 });
  ring(fx, { at: strike + 1.6, gain: 0.05, f: 1300, dur: 2.2 });
  synth.knock(fx, { at: land, gain: 0.45, seed: 4 });
  noiseSweep(fx, { at: land, dur: 0.5, gain: 0.06, f0: 300, f1: 200, seed: 11 });
  synth.knock(fx, { at: crack, gain: 0.3, seed: 6 });
  synth.knock(fx, { at: crack + 0.04, gain: 0.22, seed: 8 });
  noiseSweep(fx, { at: crack + 0.6, dur: 1.4, gain: 0.07, f0: 600, f1: 300, seed: 13 });
  ring(fx, { at: sheath + 0.45, gain: 0.05, f: 3100, dur: 0.5 });
  synth.knock(fx, { at: sheath + 0.45, gain: 0.16, seed: 10 });
  synth.reverb(fx, { mix: 0.3, size: 0.85 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

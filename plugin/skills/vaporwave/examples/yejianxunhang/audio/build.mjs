// 环境声：录像带的轻微底噪；音效：窗口弹出的两声提示音、鼠标点击、最小化时一声下滑的短音。
function tone(buf, { at, dur, f0, f1 = f0, gain = 0.05, pan = 0 }) {
  const sr = buf.sr, a = Math.floor(at * sr);
  let ph = 0;
  for (let i = 0; i < dur * sr && a + i < buf.L.length; i++) {
    const t = i / sr, k = t / dur, f = f0 * Math.pow(f1 / f0, k);
    ph += (2 * Math.PI * f) / sr;
    const v = (Math.sin(ph) + 0.25 * Math.sin(ph * 2)) * gain * Math.min(1, t / 0.005) * Math.exp(-t * 6);
    buf.L[a + i] += v * (1 - pan) * 0.7; buf.R[a + i] += v * (1 + pan) * 0.7;
  }
}
function hiss(buf, { gain = 0.004 }) {
  let x = 12345, lp = 0;
  for (let i = 0; i < buf.L.length; i++) {
    x = (x * 1103515245 + 12345) & 0x7fffffff;
    const w = (x / 0x7fffffff) * 2 - 1;
    lp += (w - lp) * 0.35;
    const t = i / buf.sr, env = Math.min(1, t / 0.5, (buf.seconds - t) / 1);
    buf.L[i] += (w - lp) * gain * env; buf.R[i] += (w - lp) * gain * env * 0.9;
  }
}
export default async function ({ synth, duration, outDir, cues }) {
  const amb = synth.buffer(duration);
  hiss(amb, { gain: 0.004 });
  const fx = synth.buffer(duration);
  const op = cues['弹窗'][0];
  tone(fx, { at: op + 0.5, dur: 0.35, f0: 880, gain: 0.05 });
  tone(fx, { at: op + 0.62, dur: 0.5, f0: 1318.5, gain: 0.045 });
  synth.knock(fx, { at: cues['点击'][0], gain: 0.08, seed: 5 });
  synth.knock(fx, { at: cues['点击'][1], gain: 0.05, seed: 6 });
  tone(fx, { at: cues['最小化'][0], dur: 0.6, f0: 990, f1: 330, gain: 0.04 });
  return [
    { file: synth.writeWav(amb, `${outDir}/ambience.wav`), start: 0, gain: 0 },
    { file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 },
  ];
}

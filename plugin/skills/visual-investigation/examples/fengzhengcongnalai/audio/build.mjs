// 音效：界面上的电子小声音。扫描载入时一段上扬的滤波噪声；框选、对应点、关键帧是短促的「嘀」（正弦小音）；
// 方位线拉出时一道细细的滑音；拖动时间轴时一串由疏到密再变疏的「嗒嗒」；三线交汇两声确认音；定位时一声低一点的「咚」。
// 底下一层很轻的机房底噪。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration), sr = fx.sr;
  const add = (i, v, pan = 0) => { if (i >= 0 && i < fx.L.length) { fx.L[i] += v * (1 - pan); fx.R[i] += v * (1 + pan); } };
  // 底噪：低通噪声加一个很轻的 50 Hz 嗡声
  {
    const r = synth.rng(3); let a = 0;
    for (let i = 0; i < fx.L.length; i++) { const t = i / sr, f = Math.min(1, t / 0.8, (duration - t) / 1.2); a += ((r() * 2 - 1) - a) * 0.03; add(i, (a * 0.04 + Math.sin(2 * Math.PI * 50 * t) * 0.004) * f); }
  }
  const blip = (at, f, { len = 0.07, gain = 0.06, pan = 0 } = {}) => {
    const a = Math.floor(at * sr);
    for (let i = 0; i < len * sr; i++) { const t = i / sr, env = Math.min(1, t / 0.003) * Math.exp(-t * (5 / len)); add(a + i, Math.sin(2 * Math.PI * f * t) * env * gain, pan); }
  };
  const glide = (at, len, f0, f1, gain = 0.03, pan = 0) => {
    const a = Math.floor(at * sr); let ph = 0;
    for (let i = 0; i < len * sr; i++) { const x = i / (len * sr), f = f0 + (f1 - f0) * x; ph += (2 * Math.PI * f) / sr; add(a + i, Math.sin(ph) * Math.sin(Math.PI * x) * gain, pan); }
  };
  const sweep = (at, len, seed, gain = 0.06) => {
    const r = synth.rng(seed), a = Math.floor(at * sr); let lp = 0, lo = 0;
    for (let i = 0; i < len * sr; i++) { const x = i / (len * sr), c = 0.05 + 0.5 * x; lp += ((r() * 2 - 1) - lp) * c; lo += (lp - lo) * 0.08; add(a + i, (lp - lo) * Math.sin(Math.PI * x) * gain); }
  };
  // 扫描载入
  sweep(cues['扫描'][0], cues['扫描'][1] - cues['扫描'][0], 11, 0.05);
  blip(cues['扫描'][1], 1320, { gain: 0.05 });
  // 检测与框选
  blip(cues['检测'][0] + 0.3, 1760, { gain: 0.045, pan: -0.2 }); blip(cues['检测'][0] + 0.42, 1760, { gain: 0.035, pan: -0.2 });
  blip(cues['框选'][0] + 0.25, 1480, { gain: 0.06, pan: -0.3 });
  // 方位线
  for (const [name, pan] of [['拉线1', -0.3], ['拉线2', 0.3], ['拉线3', 0]]) { const [a, b] = cues[name]; glide(a, b - a, 900, 1800, 0.028, pan); blip(b, 2200, { gain: 0.04, pan }); }
  // 分屏：一声低滑音
  glide(cues['分屏'][0], 0.6, 420, 260, 0.04);
  // 对应点：四声依次升高
  { const [a, b] = cues['对齐']; [0, 1, 2, 3].forEach((i) => blip(a + ((b - a) / 4) * (i + 0.8), [1320, 1480, 1660, 1760][i], { gain: 0.045, pan: -0.3 + i * 0.2 })); }
  // 拖动时间轴：嗒嗒声，中段最密
  blip(cues['按下'][0], 900, { len: 0.04, gain: 0.07 });
  { const [a, b] = cues['拖动']; let x = 0; while (x < 1) { const at = a + (b - a) * x; blip(at, 2600, { len: 0.015, gain: 0.03, pan: 0.3 }); x += 0.025 + 0.06 * Math.abs(x - 0.5) * 2; } blip(b, 900, { len: 0.04, gain: 0.06 }); }
  // 交汇：两声确认
  { const [a] = cues['交汇']; blip(a + 0.05, 1320, { len: 0.12, gain: 0.06 }); blip(a + 0.18, 1980, { len: 0.18, gain: 0.06 }); }
  // 定位：一声「咚」
  synth.knock(fx, { at: cues['定位'][0] + 0.1, gain: 0.16, seed: 21 });
  blip(cues['定位'][0] + 0.1, 660, { len: 0.3, gain: 0.05 });
  // 放大镜
  glide(cues['放大'][0], 0.45, 600, 1200, 0.025, -0.3);
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

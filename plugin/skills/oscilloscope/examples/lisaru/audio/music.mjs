// 配乐：让画面里的信号发声——两路柔和的正弦按画面上的频率比走（1:1 → 1:2 八度 → 2:3 五度），
// 方波段按谐波出现的时刻逐个叠上奇次谐波，玫瑰线段换成稀疏的拨弦。音量低、无刺耳高频。72 BPM。
const keys = (k, t) => {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const [t0, v0] = k[i - 1], [t1, v1] = k[i]; const x = (t - t0) / (t1 - t0); return v0 + (v1 - v0) * (0.5 - 0.5 * Math.cos(Math.PI * x)); }
  return k[k.length - 1][1];
};
const seg = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a)));
/** 相位连续的正弦：freq(t)、amp(t) 都是时间的函数。 */
function tone(buf, { from, to, freq, amp, pan = 0 }) {
  const sr = buf.sr, a = Math.floor(from * sr), b = Math.min(buf.L.length, Math.floor(to * sr));
  let ph = 0;
  for (let i = a; i < b; i++) {
    const t = i / sr;
    ph += (2 * Math.PI * freq(t)) / sr;
    const v = Math.sin(ph) * amp(t);
    buf.L[i] += v * (1 - pan) * 0.7;
    buf.R[i] += v * (1 + pan) * 0.7;
  }
}
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 72, meter: [4, 4], offset: 0.4, sections: [{ name: '正弦', start: 0.4, end: 4 }, { name: '李萨如', start: 4, end: 8 }, { name: '方波', start: 8, end: 11.5 }, { name: '玫瑰线', start: 11.5, end: duration }], hits: [{ name: '一比二', at: 4.6 }, { name: '二比三', at: 6.4 }] };
  const { bars } = synth.grid({ ...grid, duration });
  const U = 146.83; // D3
  const FX = [[0, 1], [6.4, 1], [7.0, 2]], FY = [[0, 1], [4.6, 1], [5.2, 2], [6.4, 2], [7.0, 3]];
  // 正弦段：一路正弦渐强
  tone(bgm, { from: 0, to: 4.6, freq: () => 2 * U, amp: (t) => 0.035 * seg(t, 0.2, 1.6) * (1 - seg(t, 3.6, 4.4)) });
  // 李萨如段：X、Y 两路，左右声道分开
  const liss = (t) => 0.035 * seg(t, 3.6, 4.4) * (1 - seg(t, 8.0, 8.6));
  tone(bgm, { from: 3.5, to: 8.7, freq: (t) => 2 * U * keys(FX, t), amp: liss, pan: -0.5 });
  tone(bgm, { from: 3.5, to: 8.7, freq: (t) => 2 * U * keys(FY, t) * 1.0015, amp: liss, pan: 0.5 });
  // 方波段：奇次谐波逐个叠上，振幅 1/k，再按 k 压低高频
  for (let i = 0; i < 8; i++) {
    const k = 2 * i + 1, at = 8.3 + i * 0.26;
    tone(bgm, { from: at, to: 11.95, freq: () => U * k, amp: (t) => (0.05 / k) * Math.exp(-i * 0.12) * seg(t, at, at + 0.3) * (1 - seg(t, 11.3, 11.9)) });
  }
  // 玫瑰线段与全片的稀疏拨弦
  bars.forEach((at, i) => {
    if (at > duration - 1.5) return;
    synth.qin(bgm, { at, note: ['D3', 'A2', 'D3', 'F3'][i % 4], dur: 2.4, gain: 0.08, bright: 0.35, vibrato: 0.1 });
  });
  [[11.9, 'D4'], [12.5, 'F4'], [13.1, 'A4'], [13.7, 'C5'], [14.1, 'A4']].forEach(([at, note]) => synth.qin(bgm, { at, note, dur: 1.6, gain: 0.09, bright: 0.55, vibrato: 0.2 }));
  synth.reverb(bgm, { mix: 0.3, size: 0.85 });
  synth.writeWav(bgm, out);
  return { grid };
}

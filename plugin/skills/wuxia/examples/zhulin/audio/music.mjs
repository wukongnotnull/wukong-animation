// 配乐：古琴感拨弦（synth.qin）与低沉鼓点，D 小调五声，66 BPM。原创旋律。
// 对峙时鼓点由疏到密；出招瞬间留一拍空白；慢动作里只有长长的泛音；落地一声重鼓，收在 D 上。
function drum(buf, { at, gain = 0.4, f0 = 92, f1 = 44, decay = 7, pan = 0 }) {
  const sr = buf.sr, s0 = Math.floor(at * sr), n = Math.floor(1.2 * sr);
  let ph = 0, seed = Math.floor(at * 1000) + 7;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < n && s0 + i < buf.L.length; i++) {
    const t = i / sr, f = f1 + (f0 - f1) * Math.exp(-t * 18);
    ph += (2 * Math.PI * f) / sr;
    const body = Math.sin(ph) * Math.exp(-t * decay);
    const skin = (rnd() * 2 - 1) * Math.exp(-t * 60) * 0.25;
    const v = (body + skin) * gain * Math.min(1, t / 0.002);
    buf.L[s0 + i] += v * (1 - pan * 0.5);
    buf.R[s0 + i] += v * (1 + pan * 0.5);
  }
}

export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = {
    bpm: 66, meter: [4, 4], offset: 0.4,
    sections: [{ name: '竹林', start: 0.4, end: 4.5 }, { name: '对峙', start: 4.5, end: 8 }, { name: '出招', start: 8, end: 12 }, { name: '收势', start: 12, end: duration }],
    hits: [{ name: '出招', at: 8.45 }, { name: '落地', at: 12.3 }],
  };
  const { beats } = synth.grid({ ...grid, duration });
  // 竹林：稀疏的拨弦动机与长余音
  [[0.6, 'D3', 3], [1.5, 'A3', 2.4], [2.4, 'C4', 2.2], [3.3, 'A3', 2.6], [4.2, 'G3', 2.6]].forEach(([at, note, dur]) => synth.qin(bgm, { at, note, dur, gain: 0.16, bright: 0.45, vibrato: 0.5, slide: note === 'C4' ? -1 : 0 }));
  synth.qin(bgm, { at: 0.5, note: 'D2', dur: 4, gain: 0.18, bright: 0.25, vibrato: 0.2 });
  // 对峙：低鼓由每两拍一下变成每拍一下，再密成八分，8.0 前戛然而止
  beats.forEach((at, i) => {
    if (at < 2 || at >= 7.9) return;
    const dense = at >= 4.5;
    if (i % 2 === 0 || dense) drum(bgm, { at, gain: dense ? 0.32 : 0.24 });
    if (at >= 6.3) drum(bgm, { at: at + 60 / 66 / 2, gain: 0.2, f0: 110, f1: 55 });
  });
  [[5.0, 'F3'], [5.9, 'E3'], [6.8, 'D3']].forEach(([at, note]) => synth.qin(bgm, { at, note, dur: 1.6, gain: 0.12, bright: 0.35, vibrato: 0.15 }));
  // 出招：8.0–8.9 留白；慢动作里高处的泛音长音
  [[8.95, 'A5', 3.2], [9.6, 'D6', 2.8], [10.5, 'G5', 2.4]].forEach(([at, note, dur]) => synth.qin(bgm, { at, note, dur, gain: 0.07, bright: 0.85, vibrato: 0.8 }));
  synth.qin(bgm, { at: 9.0, note: 'D2', dur: 3.2, gain: 0.12, bright: 0.2, vibrato: 0 });
  // 落地：一声重鼓，之后拨弦下行收在 D
  drum(bgm, { at: 12.3, gain: 0.55, f0: 80, f1: 38, decay: 4.5 });
  [[13.0, 'A3'], [13.7, 'G3'], [14.4, 'F3'], [15.0, 'D3']].forEach(([at, note], i) => synth.qin(bgm, { at, note, dur: i === 3 ? 1.0 : 1.8, gain: 0.14, bright: 0.4, vibrato: 0.5 }));
  synth.qin(bgm, { at: 15.0, note: 'D2', dur: 1.0, gain: 0.16, bright: 0.25, vibrato: 0 });
  synth.reverb(bgm, { mix: 0.36, size: 0.9 });
  synth.writeWav(bgm, out);
  return { grid };
}

// 配乐：明亮、开阔的拨弦与长音铺底，D 大调，75 BPM（一拍 0.8 秒）。
// 变焦每跨过一个数量级（当前尺度经过 1 毫米、1 厘米……1 千米），响一声上行的钟音；变焦曲线与 shots/common.js 相同。
// 五段跟着画面走：叶脉（稀疏的高音点）→ 叶子（琶音进来）→ 树（低音进来）→ 林子（琶音加密）→ 山（长和弦收住）。
const ZOOM = { t0: 0.8, t1: 14.2, from: -2.5, to: 3.5, ramp: 0.18 }, SHIFT = Math.log10(3);
function track(t, o) {
  const a = o.ramp, x = Math.min(1, Math.max(0, (t - o.t0) / (o.t1 - o.t0)));
  const A = (u) => u / 2 - (a / (2 * Math.PI)) * Math.sin((Math.PI * u) / a);
  const area = x < a ? A(x) : x <= 1 - a ? a / 2 + (x - a) : 1 - a - A(1 - x);
  return o.from + ((o.to - o.from) * area) / (1 - a);
}
/** 当前尺度跨过每个整数量级的时刻。 */
export function decades() {
  const out = [];
  let prev = track(0, ZOOM) - SHIFT;
  for (let t = 0.01; t <= 16; t += 0.01) {
    const q = track(t, ZOOM) - SHIFT;
    if (Math.floor(q + 1e-6) > Math.floor(prev + 1e-6)) out.push({ at: Number(t.toFixed(2)), n: Math.floor(q + 1e-6) });
    prev = q;
  }
  return out;
}

export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration), sr = bgm.sr;
  const beat = 0.8;
  const grid = { bpm: 75, meter: [4, 4], offset: 0, sections: [{ name: '叶脉', start: 0, end: 3.8 }, { name: '叶子', start: 3.8, end: 7.5 }, { name: '树', start: 7.5, end: 10.4 }, { name: '林子', start: 10.4, end: 12.5 }, { name: '山', start: 12.5, end: duration }], hits: decades().map((d) => ({ name: `数量级${d.n}`, at: d.at })) };
  // 长音铺底：几个正弦叠加，缓起缓收
  const pad = (at, dur, notes, gain) => {
    const s0 = Math.floor(at * sr), n = Math.floor(dur * sr);
    for (const note of notes) {
      const f = synth.freq(note);
      for (let i = 0; i < n && s0 + i < bgm.L.length; i++) {
        const t = i / sr, env = Math.min(1, t / 1.2, (dur - t) / 1.5), v = (Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(2 * Math.PI * (f * 1.003) * t)) * env * gain;
        bgm.L[s0 + i] += v; bgm.R[s0 + i] += v;
      }
    }
  };
  pad(0, 7.6, ['D3', 'A3', 'F#4'], 0.025);
  pad(7.2, 5.6, ['B2', 'F#3', 'D4'], 0.025);
  pad(12.2, duration - 12.2, ['D3', 'A3', 'D4', 'F#4'], 0.028);
  const pluck = (at, note, gain = 0.1, pan = 0, dur = 1.2) => synth.qin(bgm, { at, note, dur, gain, bright: 0.85, vibrato: 0, pan });
  // 叶脉：两拍一个高音点
  ['A5', 'F#5', 'D6', 'A5'].forEach((n, i) => pluck(0.4 + i * 2 * beat, n, 0.07, i % 2 ? 0.3 : -0.3));
  // 叶子与树：八分音符琶音
  const arp = ['D4', 'A4', 'F#5', 'A4', 'E5', 'A4', 'F#5', 'D5'], arp2 = ['B3', 'F#4', 'D5', 'F#4', 'C#5', 'F#4', 'D5', 'B4'];
  for (let t = 3.6, i = 0; t < 12.4; t += beat / 2, i++) pluck(t, (t < 7.2 ? arp : arp2)[i % 8], t < 4.8 ? 0.05 + 0.04 * ((t - 3.6) / 1.2) : 0.09, i % 2 ? 0.25 : -0.25, 0.8);
  // 林子：琶音加密成十六分音符
  for (let t = 10.4, i = 0; t < 12.4; t += beat / 4, i++) pluck(t, arp2[(i * 3) % 8], 0.045, i % 2 ? -0.35 : 0.35, 0.5);
  // 树起低音
  for (let t = 7.2; t < 12.4; t += beat * 2) synth.qin(bgm, { at: t, note: t < 10.4 ? 'B1' : 'G1', dur: 1.6, gain: 0.16, bright: 0.35, vibrato: 0 });
  // 每跨过一个数量级一声上行钟音
  const bells = ['A5', 'B5', 'D6', 'E6', 'F#6', 'A6'];
  decades().forEach((d, i) => synth.qin(bgm, { at: d.at, note: bells[Math.min(i, bells.length - 1)], dur: 2, gain: 0.09, bright: 1, vibrato: 0 }));
  // 山：长和弦收住
  ['D2', 'A2', 'D3', 'F#3', 'A3', 'D4', 'F#4'].forEach((n, i) => synth.qin(bgm, { at: 12.6 + i * 0.04, note: n, dur: 3.2, gain: 0.08, bright: 0.7, vibrato: 0 }));
  synth.reverb(bgm, { mix: 0.22, size: 0.7 });
  synth.writeWav(bgm, out);
  return { grid };
}

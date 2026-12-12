// 配乐：低沉的长音与慢慢升起的和声（失谐锯齿波经低通 + 低音拨弦），C 小调，60 BPM，很长的混响。全部原创。
const midi = (m) => 440 * 2 ** ((m - 69) / 12);
function swell(buf, { at, dur, notes, gain, open = 0.02 }) {
  const sr = buf.sr, a = Math.floor(at * sr), n = Math.floor(dur * sr), ph = notes.map(() => [0, 0, 0]);
  let lp = 0;
  for (let i = 0; i < n && a + i < buf.L.length; i++) {
    const t = i / sr, env = Math.min(1, t / (dur * 0.6)) * Math.min(1, (dur - t) / 0.8);
    let v = 0;
    notes.forEach((m, j) => [0.995, 1, 1.005].forEach((d, k) => { ph[j][k] = (ph[j][k] + (midi(m) * d) / sr) % 1; v += ph[j][k] * 2 - 1; }));
    lp += (v - lp) * (open + 0.03 * (t / dur));
    buf.L[a + i] += lp * gain * env; buf.R[a + i] += lp * gain * env * 0.94;
  }
}
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 60, meter: [4, 4], offset: 0.3, sections: [{ name: '深空', start: 0.3, end: 4 }, { name: '日出', start: 4, end: 8 }, { name: '出发', start: 8, end: 11.5 }, { name: '片名', start: 11.5, end: duration }], hits: [{ name: '片名', at: 12.1 }] };
  synth.grid({ ...grid, duration });
  synth.qin(bgm, { at: 0.3, note: 'C2', dur: 8, gain: 0.16, bright: 0.2, vibrato: 0 });
  swell(bgm, { at: 0.5, dur: 4.2, notes: [48, 55], gain: 0.03 });
  swell(bgm, { at: 4.0, dur: 4.4, notes: [51, 55, 60], gain: 0.035 });
  swell(bgm, { at: 8.0, dur: 4.2, notes: [53, 56, 60, 63], gain: 0.04 });
  swell(bgm, { at: 12.0, dur: duration - 12.0, notes: [48, 55, 60, 63, 67], gain: 0.045, open: 0.05 });
  synth.qin(bgm, { at: 8.0, note: 'F2', dur: 4, gain: 0.14, bright: 0.2 });
  synth.qin(bgm, { at: 12.0, note: 'C2', dur: 3, gain: 0.18, bright: 0.25 });
  synth.reverb(bgm, { mix: 0.5, size: 0.95 });
  synth.writeWav(bgm, out);
  return { grid };
}

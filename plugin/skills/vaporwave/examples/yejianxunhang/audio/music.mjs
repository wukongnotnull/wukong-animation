// 配乐：慢速、带合唱感的和弦（每个音三把略微失谐的锯齿波经低通，像老合成器的合唱效果）与长混响，
// 低音拨弦与稀疏的电钢琴式高音。Fmaj9 → Em9 → Dm9 → Cmaj9，76 BPM。全部原创。
const midi = (m) => 440 * 2 ** ((m - 69) / 12);
function chorusPad(buf, { at, dur, notes, gain = 0.03 }) {
  const sr = buf.sr, a = Math.floor(at * sr), n = Math.floor(dur * sr);
  const det = [-0.006, 0, 0.0065];
  const st = notes.map(() => det.map(() => 0));
  let lpL = 0, lpR = 0;
  for (let i = 0; i < n && a + i < buf.L.length; i++) {
    const t = i / sr, env = Math.min(1, t / 0.9, (dur - t) / 1.1);
    let l = 0, r = 0;
    notes.forEach((m, j) => det.forEach((d, k) => {
      const f = midi(m) * (1 + d + 0.002 * Math.sin(2 * Math.PI * (0.4 + k * 0.13) * t));
      st[j][k] = (st[j][k] + f / sr) % 1;
      const saw = st[j][k] * 2 - 1;
      if (k === 0) l += saw; else if (k === 2) r += saw; else { l += saw * 0.6; r += saw * 0.6; }
    }));
    lpL += (l - lpL) * 0.045; lpR += (r - lpR) * 0.045;
    buf.L[a + i] += lpL * gain * env / notes.length;
    buf.R[a + i] += lpR * gain * env / notes.length;
  }
}
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 76, meter: [4, 4], offset: 0.3, sections: [{ name: '网格', start: 0.3, end: 4 }, { name: '石膏柱', start: 4, end: 8 }, { name: '窗口', start: 8, end: 11.5 }, { name: '远方', start: 11.5, end: duration }], hits: [{ name: '弹窗', at: 8.3 }] };
  const { bars } = synth.grid({ ...grid, duration });
  const CH = [[41, 57, 60, 64, 67], [40, 55, 59, 62, 66], [38, 53, 57, 60, 64], [36, 52, 55, 59, 62]];
  bars.forEach((at, i) => {
    if (at > duration - 0.8) return;
    const ch = CH[i % 4], dur = Math.min(3.4, duration - at);
    chorusPad(bgm, { at, dur, notes: ch.slice(1), gain: 0.22 });
    synth.qin(bgm, { at, note: midi(ch[0]), dur: 3, gain: 0.16, bright: 0.25, vibrato: 0.05 });
    synth.qin(bgm, { at: at + 1.58, note: midi(ch[0] + 7), dur: 1.5, gain: 0.08, bright: 0.25 });
    [2, 3, 4].forEach((j, k) => synth.qin(bgm, { at: at + 0.79 * (k + 1), note: midi(ch[j] + 12), dur: 1.2, gain: 0.035, bright: 0.7, vibrato: 0.1, pan: (k - 1) * 0.4 }));
  });
  synth.reverb(bgm, { mix: 0.45, size: 0.95 });
  synth.writeWav(bgm, out);
  return { grid };
}

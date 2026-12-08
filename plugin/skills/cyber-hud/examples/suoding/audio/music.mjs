// 配乐：冷色的电子脉冲。低音按八分音符持续跳动（方波经低通），上面一条小调琶音（短促的合成拨音），
// 锁定之后加入长音铺底；故障处整段压低半秒。A 小调，100 BPM。全部原创。
const midi = (m) => 440 * 2 ** ((m - 69) / 12);
function pluck(buf, { at, note, dur = 0.25, gain = 0.05, pan = 0, cut = 0.08 }) {
  const sr = buf.sr, a = Math.floor(at * sr), f = midi(note);
  let ph = 0, lp = 0;
  for (let i = 0; i < dur * sr && a + i < buf.L.length; i++) {
    const t = i / sr;
    ph = (ph + f / sr) % 1;
    const sq = ph < 0.5 ? 1 : -1;
    lp += (sq - lp) * (cut + 0.25 * Math.exp(-t * 18));
    const v = lp * gain * Math.min(1, t / 0.003) * Math.exp(-t * (4 / dur));
    buf.L[a + i] += v * (1 - pan) * 0.7; buf.R[a + i] += v * (1 + pan) * 0.7;
  }
}
function pad(buf, { at, dur, notes, gain = 0.02 }) {
  const sr = buf.sr, a = Math.floor(at * sr);
  for (let i = 0; i < dur * sr && a + i < buf.L.length; i++) {
    const t = i / sr, env = Math.min(1, t / 1.2, (dur - t) / 1.2);
    let v = 0;
    for (const m of notes) v += Math.sin(2 * Math.PI * midi(m) * t) + 0.4 * Math.sin(2 * Math.PI * midi(m) * 1.004 * t);
    v *= gain * env / notes.length;
    buf.L[a + i] += v; buf.R[a + i] += v;
  }
}
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 100, meter: [4, 4], offset: 0.2, sections: [{ name: '展开', start: 0.2, end: 4 }, { name: '扫描', start: 4, end: 8 }, { name: '锁定', start: 8, end: 11.5 }, { name: '收起', start: 11.5, end: duration }], hits: [{ name: '锁定', at: 9.8 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const roots = [33, 33, 29, 31];
  const arp = [[57, 60, 64, 67], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67]];
  const duck = (t) => (t > 12.7 && t < 13.2 ? 0.25 : 1);
  beats.forEach((at, i) => {
    if (at > duration - 0.6) return;
    const bar = Math.floor(i / 4) % 4;
    for (const off of [0, 0.3]) pluck(bgm, { at: at + off, note: roots[bar] + 12, dur: 0.28, gain: 0.11 * duck(at), cut: 0.05 });
    if (at > 2.2) [0, 1, 2, 3].forEach((k) => { const tt = at + k * 0.15; pluck(bgm, { at: tt, note: arp[bar][(i + k) % 4] + 12, dur: 0.18, gain: 0.03 * duck(tt), pan: k % 2 ? 0.35 : -0.35, cut: 0.12 }); });
  });
  pad(bgm, { at: 9.8, dur: duration - 9.8, notes: [57, 64, 69, 72], gain: 0.05 });
  synth.reverb(bgm, { mix: 0.28, size: 0.7 });
  synth.writeWav(bgm, out);
  return { grid };
}

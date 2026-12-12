// 配乐：慢速的合成器长音（失谐锯齿波经低通）与电钢琴般的拨弦，A 小调，80 BPM，长混响。全部原创。
const midi = (m) => 440 * 2 ** ((m - 69) / 12);
function pad(buf, { at, dur, notes, gain }) {
  const sr = buf.sr, a = Math.floor(at * sr), n = Math.floor(dur * sr), ph = notes.map(() => [0, 0]);
  let lp = 0;
  for (let i = 0; i < n && a + i < buf.L.length; i++) {
    const t = i / sr, env = Math.min(1, t / 1.2, (dur - t) / 1.2);
    let v = 0;
    notes.forEach((m, j) => [0.996, 1.004].forEach((d, k) => { ph[j][k] = (ph[j][k] + (midi(m) * d) / sr) % 1; v += ph[j][k] * 2 - 1; }));
    lp += (v - lp) * 0.03;
    buf.L[a + i] += lp * gain * env; buf.R[a + i] += lp * gain * env * 0.92;
  }
}
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 80, meter: [4, 4], offset: 0.3, sections: [{ name: '亮灯', start: 0.3, end: 4 }, { name: '的士', start: 4, end: 7.5 }, { name: '冰室', start: 7.5, end: 11.5 }, { name: '整条街', start: 11.5, end: duration }], hits: [] };
  const { beats, bars } = synth.grid({ ...grid, duration });
  const CH = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]];
  bars.forEach((at, i) => { if (at < duration - 1) { pad(bgm, { at, dur: Math.min(3.2, duration - at), notes: CH[i % 4], gain: 0.05 }); synth.qin(bgm, { at, note: midi(CH[i % 4][0] - 24), dur: 3, gain: 0.13, bright: 0.25 }); } });
  const mel = [76, null, 72, 74, null, 71, 72, null, 69, null, 71, 72, null, 74, 76, null];
  beats.forEach((at, i) => { if (i >= 4 && mel[i % 16] && at < duration - 1.2) synth.qin(bgm, { at, note: midi(mel[i % 16]), dur: 1.4, gain: 0.05, bright: 0.6, vibrato: 0.3 }); });
  synth.reverb(bgm, { mix: 0.45, size: 0.9 });
  synth.writeWav(bgm, out);
  return { grid };
}

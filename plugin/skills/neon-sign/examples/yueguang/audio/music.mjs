// 配乐：深夜小店的慢速和弦。柔和的正弦铺底（Dm9 → G13 → Cmaj9 → Am7，每和弦两拍半）与稀疏的拨弦，
// 招牌亮起后加一条高音旋律。68 BPM，音量低，大混响。
const midi = (m) => 440 * 2 ** ((m - 69) / 12);
/** 柔和铺底：几个正弦加轻微失谐，缓起缓收。 */
function pad(buf, { at, dur, notes, gain = 0.03 }) {
  const sr = buf.sr, a = Math.floor(at * sr), n = Math.floor(dur * sr);
  for (let i = 0; i < n && a + i < buf.L.length; i++) {
    const t = i / sr, env = Math.min(1, t / 0.8, (dur - t) / 1.0);
    let v = 0;
    for (const m of notes) { const f = midi(m); v += Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(2 * Math.PI * (f * 1.003) * t + 1.3); }
    v *= gain * env / notes.length;
    buf.L[a + i] += v * 0.9; buf.R[a + i] += v;
  }
}
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 68, meter: [4, 4], offset: 0.4, sections: [{ name: '黑墙', start: 0.4, end: 4 }, { name: '营业中', start: 4, end: 8 }, { name: '灯管', start: 8, end: 11.5 }, { name: '整块招牌', start: 11.5, end: duration }], hits: [{ name: '店名', at: 8.3 }] };
  const { bars } = synth.grid({ ...grid, duration });
  const CH = [[50, 57, 60, 64, 65], [43, 53, 57, 59, 64], [48, 55, 59, 62, 64], [45, 55, 60, 64, 67]];
  bars.forEach((at, i) => {
    if (at > duration - 1) return;
    const ch = CH[i % 4];
    pad(bgm, { at, dur: Math.min(3.9, duration - at), notes: ch.slice(1), gain: 0.05 });
    synth.qin(bgm, { at, note: midi(ch[0] - 12 + 12), dur: 3, gain: 0.12, bright: 0.3, vibrato: 0.05 });
    synth.qin(bgm, { at: at + 1.77, note: midi(ch[2] + 12), dur: 1.6, gain: 0.05, bright: 0.45, pan: 0.3 });
  });
  // 店名亮起后的高音旋律
  [[8.35, 'A4'], [9.25, 'C5'], [10.05, 'D5'], [10.8, 'E5'], [11.4, 'G5'], [12.3, 'E5'], [13.2, 'D5'], [13.9, 'A4']].forEach(([at, note], k) =>
    synth.qin(bgm, { at, note, dur: 2.2, gain: 0.07, bright: 0.55, vibrato: 0.15, pan: k % 2 ? 0.25 : -0.25 }));
  synth.reverb(bgm, { mix: 0.38, size: 0.9 });
  synth.writeWav(bgm, out);
  return { grid };
}

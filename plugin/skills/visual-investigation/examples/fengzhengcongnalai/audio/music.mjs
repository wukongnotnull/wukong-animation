// 配乐：克制的「分析」小曲，A 小调，92 BPM。底下一层慢起慢落的正弦长音（Am — F — C — G），
// 上面每拍一声很轻的拨弦脉冲，像界面在运算；三线交汇（13.4 秒）时脉冲停住，落到 A 大三和弦，结论出来后长音收住。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration), sr = bgm.sr;
  const HIT = 13.4, VERDICT = 15.0;
  const grid = { bpm: 92, meter: [4, 4], offset: 0.2, sections: [{ name: '载入', start: 0, end: 3.5 }, { name: '框选', start: 3.5, end: 7 }, { name: '分屏', start: 7, end: 10.5 }, { name: '交汇', start: 10.5, end: 14 }, { name: '结论', start: 14, end: duration }], hits: [{ name: '交汇', at: HIT }, { name: '定位', at: VERDICT }] };
  const { beats } = synth.grid({ ...grid, duration });
  // 正弦长音：每个和弦 2 小节，慢起慢落
  const pad = (at, len, notes, gain) => {
    for (const [j, n] of notes.entries()) {
      const f = synth.freq(n), a = Math.floor(at * sr), N = Math.floor(len * sr), pan = (j - (notes.length - 1) / 2) * 0.3;
      for (let i = 0; i < N && a + i < bgm.L.length; i++) {
        const t = i / sr, env = Math.min(1, t / 0.9, (len - t) / 1.1) ** 2;
        const v = (Math.sin(2 * Math.PI * f * t) + 0.25 * Math.sin(2 * Math.PI * f * 2.003 * t)) * env * gain * (0.85 + 0.15 * Math.sin(t * 1.7 + j));
        bgm.L[a + i] += v * (1 - pan); bgm.R[a + i] += v * (1 + pan);
      }
    }
  };
  const bar = (4 * 60) / 92, chords = [['A2', 'E3', 'C4'], ['F2', 'C3', 'A3'], ['C3', 'G3', 'E4'], ['G2', 'D3', 'B3']];
  for (let i = 0, at = 0.2; at < HIT - 0.2; i++, at += bar * 1.5) pad(at, Math.min(bar * 1.5 + 0.8, HIT + 0.4 - at), chords[i % 4], 0.022);
  // 脉冲：每拍一声低拨弦，反拍一声更轻的高音
  const tops = ['E5', 'C5', 'A4', 'B4'];
  beats.forEach((at, i) => {
    if (at > HIT - 0.05) return;
    const k = Math.min(1, at / 1.5);
    synth.qin(bgm, { at, note: i % 4 === 0 ? 'A2' : 'E3', dur: 0.5, gain: 0.09 * k, bright: 0.3, vibrato: 0 });
    if (at > 3.4 && i % 2 === 1) synth.qin(bgm, { at: at + 0.16, note: tops[(i >> 1) % 4], dur: 0.3, gain: 0.035, bright: 0.9, vibrato: 0, pan: i % 4 === 1 ? -0.35 : 0.35 });
  });
  // 交汇：A 大三和弦长音；定位时一声高音
  pad(HIT, duration - HIT, ['A2', 'E3', 'A3', 'C#4', 'E4'], 0.024);
  ['A3', 'C#4', 'E4', 'A4'].forEach((note, i) => synth.qin(bgm, { at: HIT + i * 0.05, note, dur: 2.4, gain: 0.07, bright: 0.7, vibrato: 0, pan: -0.3 + i * 0.2 }));
  synth.qin(bgm, { at: VERDICT, note: 'E5', dur: 2.2, gain: 0.06, bright: 0.85, vibrato: 0.1 });
  synth.qin(bgm, { at: VERDICT + 0.12, note: 'A5', dur: 2.0, gain: 0.04, bright: 0.85, vibrato: 0.1 });
  synth.reverb(bgm, { mix: 0.22, size: 0.8 });
  synth.writeWav(bgm, out);
  return { grid };
}

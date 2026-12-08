// 配乐：冷静的电子感，A 小调，96 BPM。低音长音铺底 + 十六分音符的明亮拨弦琶音（音量很低，像数据在流动）；
// 聚合（3.3 秒起）时琶音渐密渐响，点亮（7.5 秒）时琶音停住、只留一个高音长音，爆散（8.8 秒）后回到琶音并转到大调，
// 收拢成片名（11.6 秒起）时上行，收在 A 大三和弦上。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration), sr = bgm.sr;
  const LIT = 7.5, BOOM = 8.8, GATHER = 11.6;
  const grid = { bpm: 96, meter: [4, 4], offset: 0.2, sections: [{ name: '漂浮', start: 0, end: 3.3 }, { name: '聚合', start: 3.3, end: LIT }, { name: '点亮', start: LIT, end: BOOM }, { name: '星云', start: BOOM, end: GATHER }, { name: '片名', start: GATHER, end: duration }], hits: [{ name: '点亮', at: LIT }, { name: '爆散', at: BOOM }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tone = (at, len, note, gain, pan = 0, att = 1.5) => {
    const f = synth.freq(note), a = Math.floor(at * sr), n = Math.floor(len * sr);
    for (let i = 0; i < n; i++) {
      const t = i / sr, j = a + i; if (j >= bgm.L.length) break;
      const env = Math.min(1, t / att) * Math.min(1, (len - t) / 1.5);
      const v = (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(2 * Math.PI * f * 2.003 * t) + 0.12 * Math.sin(2 * Math.PI * f * 3 * t)) * env * gain;
      bgm.L[j] += v * (1 - pan) * 0.7; bgm.R[j] += v * (1 + pan) * 0.7;
    }
  };
  tone(0, BOOM + 0.2, 'A1', 0.08); tone(0, BOOM, 'E2', 0.04, 0.2);
  tone(BOOM, duration - BOOM, 'A1', 0.08, 0, 0.6); tone(BOOM, duration - BOOM, 'C#3', 0.03, -0.2, 2);
  tone(LIT, BOOM - LIT + 1.2, 'E6', 0.025, 0.3, 0.6);
  const minor = ['A4', 'C5', 'E5', 'B4', 'A4', 'E5', 'C5', 'G5'], major = ['A4', 'C#5', 'E5', 'B4', 'A4', 'E5', 'C#5', 'F#5'];
  const step = 60 / 96 / 4;
  for (let t = 0.2, k = 0; t < duration - 1.6; t += step, k++) {
    if (t >= LIT && t < BOOM) continue;
    const dens = t < 3.3 ? 0.35 : t < LIT ? 0.35 + 0.65 * (t - 3.3) / (LIT - 3.3) : t < GATHER ? 0.8 : 1;
    if ((k % 4) && (k * 0.37) % 1 > dens) continue;
    const scale = t >= BOOM ? major : minor, note = scale[k % 8].replace(/\d/, (d) => String(+d + (t >= GATHER && k % 8 > 4 ? 1 : 0)));
    synth.qin(bgm, { at: t, note, dur: 0.5, gain: 0.03 + 0.02 * dens, bright: 0.95, vibrato: 0, pan: Math.sin(k * 0.7) * 0.5 });
  }
  ['A3', 'C#4', 'E4', 'A4', 'C#5'].forEach((note, i) => tone(duration - 2.6 + i * 0.05, 2.6, note, 0.03, -0.4 + i * 0.2, 0.4));
  synth.reverb(bgm, { mix: 0.3, size: 0.85 });
  // 混响也要跟片尾一起落定，不在还有余音时切文件。
  const fade = Math.floor(0.3 * sr);
  for (let i = 0; i < fade; i++) {
    const j = bgm.L.length - fade + i, gain = (1 - i / (fade - 1)) ** 2;
    bgm.L[j] *= gain; bgm.R[j] *= gain;
  }
  synth.writeWav(bgm, out);
  return { grid, beats: beats.length };
}

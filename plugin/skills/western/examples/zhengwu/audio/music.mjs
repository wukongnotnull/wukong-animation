// 配乐：空旷的单音拨弦 + 口哨感长音，A 小调，70 BPM。原创旋律，正午钟响后只留余音。
// 口哨是带颤音与滑音的正弦长音，直接写进 synth.buffer。
function whistle(buf, { at, dur, from, to = from, gain = 0.05, pan = 0 }) {
  const sr = buf.sr, n = Math.floor(dur * sr), s0 = Math.floor(at * sr);
  const f0 = typeof from === 'number' ? from : null;
  let ph = 0;
  for (let i = 0; i < n && s0 + i < buf.L.length; i++) {
    const t = i / sr, k = t / dur;
    const glide = Math.min(1, t / 0.18);
    const f = (f0 ?? from) * (1 - glide) + to * glide;
    const vib = 1 + 0.006 * Math.sin(2 * Math.PI * 5.2 * t) * Math.min(1, t / 0.5);
    ph += (2 * Math.PI * f * vib) / sr;
    const env = Math.min(1, t / 0.12) * Math.min(1, (dur - t) / 0.5);
    const v = (Math.sin(ph) + 0.08 * Math.sin(2 * ph)) * env * gain * (0.92 + 0.08 * Math.sin(2 * Math.PI * 0.7 * t + k));
    buf.L[s0 + i] += v * (1 - pan) * 0.7;
    buf.R[s0 + i] += v * (1 + pan) * 0.7;
  }
}

export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 70, meter: [4, 4], offset: 0.3, sections: [{ name: '小镇', start: 0.3, end: 4.5 }, { name: '空街', start: 4.5, end: 8 }, { name: '眼睛', start: 8, end: 11 }, { name: '正午', start: 11, end: duration }], hits: [{ name: '片名', at: 0.6 }, { name: '正午', at: 13.3 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const f = synth.freq;
  // 低音：每两拍一下空五度拨弦（A–E），眼睛段起改成每拍，越来越紧
  beats.forEach((at, i) => {
    if (at > 13.2) return;
    const dense = at >= 8;
    if (i % 2 === 0 || dense) synth.qin(bgm, { at, note: i % 4 < 2 ? 'A2' : 'E2', dur: 2.2, gain: dense ? 0.14 : 0.17, bright: 0.3, vibrato: 0.1 });
    if (i % 4 === 2 && !dense) synth.qin(bgm, { at: at + 0.02, note: 'E3', dur: 1.6, gain: 0.08, bright: 0.4 });
  });
  // 高音拨弦：稀疏的下行动机
  [[1.2, 'E4'], [2.1, 'D4'], [2.95, 'C4'], [4.6, 'A3'], [6.3, 'E4'], [7.0, 'G4'], [7.8, 'E4']].forEach(([at, note]) => synth.qin(bgm, { at, note, dur: 2.4, gain: 0.11, bright: 0.65, vibrato: 0.45, slide: 0.5 }));
  // 口哨感长音：两句，第二句在对峙时停在一个悬着的音上
  whistle(bgm, { at: 1.4, dur: 2.2, from: f('A4'), to: f('E5'), gain: 0.045, pan: -0.2 });
  whistle(bgm, { at: 3.8, dur: 1.6, from: f('D5'), to: f('C5'), gain: 0.04, pan: -0.2 });
  whistle(bgm, { at: 8.4, dur: 2.6, from: f('B4'), to: f('B4'), gain: 0.035, pan: 0.2 });
  whistle(bgm, { at: 11.4, dur: 1.8, from: f('C5'), to: f('B4'), gain: 0.035, pan: 0.2 });
  // 正午后：一个长长的低音收尾
  synth.qin(bgm, { at: 13.3, note: 'A1', dur: 1.6, gain: 0.2, bright: 0.25, vibrato: 0 });
  synth.reverb(bgm, { mix: 0.38, size: 0.92 });
  synth.writeWav(bgm, out);
  return { grid };
}

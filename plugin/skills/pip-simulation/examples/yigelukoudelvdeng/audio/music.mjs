// 配乐：明快的科普小曲，D 大调，104 BPM。拨弦琶音像城市在流动；红灯排队时（5.5–8.3 秒）琶音收成单音、低音停在属音上等待，
// 绿灯一亮（8.3 秒）低音回到主音、琶音重新走起来；最后 12 条曲线弹出时一拍一个高音，收在主和弦上。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const GREEN = 8.3, SPARKS = 13.0;
  const grid = { bpm: 104, meter: [4, 4], offset: 0.15, sections: [{ name: '路网', start: 0, end: 3.5 }, { name: '小窗', start: 3.5, end: 7.5 }, { name: '绿灯', start: 7.5, end: 12 }, { name: '全路网', start: 12, end: duration }], hits: [{ name: '绿灯', at: GREEN }, { name: '曲线', at: SPARKS }] };
  const { beats } = synth.grid({ ...grid, duration });
  const chords = [['D3', 'F#3', 'A3', 'D4'], ['B2', 'D3', 'F#3', 'B3'], ['G2', 'B2', 'D3', 'G3'], ['A2', 'C#3', 'E3', 'A3']];
  beats.forEach((at, i) => {
    if (at > duration - 1.6) return;
    const waiting = at >= 5.5 && at < GREEN;
    const ch = waiting ? ['A2', 'E3', 'A3', 'C#4'] : chords[Math.floor(i / 8) % 4];
    const fade = Math.min(1, at / 1.2);
    if (i % 2 === 0) synth.qin(bgm, { at, note: ch[0], dur: 0.9, gain: 0.13 * fade, bright: 0.35, vibrato: 0 });
    // 琶音：每拍两个八分音
    if (!waiting || i % 2 === 0) for (const h of [0, 1]) synth.qin(bgm, { at: at + h * 0.288, note: ch[1 + ((i * 2 + h) % 3)].replace(/\d/, (d) => String(+d + 1)), dur: 0.4, gain: (waiting ? 0.035 : 0.055) * fade, bright: 0.85, vibrato: 0, pan: h ? 0.3 : -0.3 });
  });
  // 绿灯：低音回到主音、一串上行
  ['D4', 'F#4', 'A4', 'D5'].forEach((note, i) => synth.qin(bgm, { at: GREEN + i * 0.07, note, dur: 1.2, gain: 0.06, bright: 0.85, vibrato: 0, pan: -0.3 + i * 0.2 }));
  synth.qin(bgm, { at: GREEN, note: 'D2', dur: 2, gain: 0.16, bright: 0.3, vibrato: 0 });
  // 收尾：主和弦长音
  ['D3', 'A3', 'D4', 'F#4', 'A4'].forEach((note, i) => synth.qin(bgm, { at: duration - 1.9 + i * 0.04, note, dur: 1.9, gain: 0.07, bright: 0.7, vibrato: 0, pan: -0.3 + i * 0.15 }));
  synth.reverb(bgm, { mix: 0.18, size: 0.7 });
  synth.writeWav(bgm, out);
  return { grid };
}

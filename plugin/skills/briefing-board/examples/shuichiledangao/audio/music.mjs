// 配乐：轻松的「推理」小曲，F 大调，100 BPM。拨弦走低音的八分音符，上面一支踮着脚的短旋律；
// 拉回全貌、红笔圈出猫时（13.4 秒）落到主和弦，再用一个滑上去的高音收住，像在偷笑。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 100, meter: [4, 4], offset: 0.3, sections: [{ name: '现场', start: 0, end: 3.5 }, { name: '嫌疑人', start: 3.5, end: 8 }, { name: '证物', start: 8, end: 11.5 }, { name: '结论', start: 11.5, end: duration }], hits: [{ name: '圈出', at: 13.4 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const bass = ['F2', 'C3', 'D2', 'A2', 'Bb1', 'F2', 'C2', 'G2'];
  const tune = ['A4', null, 'C5', 'A4', 'G4', null, 'F4', null, 'D4', 'F4', null, 'A4', 'G4', null, null, null];
  beats.forEach((at, i) => {
    if (at > 13.3) return;
    const b = bass[(i >> 1) % 8];
    synth.qin(bgm, { at, note: b, dur: 0.5, gain: 0.14, bright: 0.4, vibrato: 0 });
    synth.qin(bgm, { at: at + 0.3, note: b, dur: 0.25, gain: 0.06, bright: 0.4, vibrato: 0 });
    // 旋律：定格讲证物时（8–11.5 秒）变稀，只留每小节第一拍
    const n = tune[i % 16];
    const sparse = at >= 8 && at < 11.5;
    if (n && (!sparse || i % 4 === 0)) synth.qin(bgm, { at: at + (i % 2 ? 0.15 : 0), note: n, dur: 0.35, gain: 0.07, bright: 0.85, vibrato: 0, pan: 0.25 });
  });
  // 结论：主和弦与滑音
  ['F3', 'A3', 'C4', 'F4', 'A4'].forEach((note, i) => synth.qin(bgm, { at: 13.4 + i * 0.04, note, dur: 2.2, gain: 0.08, bright: 0.75, vibrato: 0, pan: -0.3 + i * 0.15 }));
  synth.qin(bgm, { at: 13.4, note: 'F2', dur: 2.2, gain: 0.18, bright: 0.35, vibrato: 0 });
  synth.qin(bgm, { at: 14.2, note: 'C5', dur: 1.2, gain: 0.07, bright: 0.9, vibrato: 0.2, slide: 5 });
  synth.reverb(bgm, { mix: 0.2, size: 0.7 });
  synth.writeWav(bgm, out);
  return { grid };
}

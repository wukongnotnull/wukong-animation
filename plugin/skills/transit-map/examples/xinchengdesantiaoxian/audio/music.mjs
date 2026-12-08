// 配乐：轻快的「通车」小曲，C 大调，112 BPM。拨弦走低音八分音符，像车轮压过轨缝；每画出一条线加一层：
// 1 号线时只有低音与一支短旋律，2 号线进来加上反拍高音，3 号线进来旋律升高八度；列车出发后节奏不变，到站（15.98 秒）落到主和弦。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const L2 = 7.6, L3 = 8.9, GO = 12.9, ARRIVE = 15.98;
  const grid = { bpm: 112, meter: [4, 4], offset: 0.2, sections: [{ name: '底图', start: 0, end: 3.5 }, { name: '一号线', start: 3.5, end: 7.5 }, { name: '换乘站', start: 7.5, end: 12 }, { name: '行程', start: 12, end: duration }], hits: [{ name: '出发', at: GO }, { name: '到站', at: ARRIVE }] };
  const { beats } = synth.grid({ ...grid, duration });
  const bass = ['C3', 'G2', 'A2', 'E2', 'F2', 'C3', 'G2', 'G2'];
  const tune = ['E4', 'G4', 'C5', null, 'B4', 'G4', 'A4', null, 'F4', 'A4', 'C5', null, 'D5', 'B4', 'G4', null];
  beats.forEach((at, i) => {
    if (at > ARRIVE - 0.05) return;
    const b = bass[(i >> 1) % 8], f = Math.min(1, at / 1.5);
    synth.qin(bgm, { at, note: b, dur: 0.4, gain: 0.13 * f, bright: 0.4, vibrato: 0 });
    synth.qin(bgm, { at: at + 0.268, note: b, dur: 0.22, gain: 0.06 * f, bright: 0.4, vibrato: 0 });
    if (at >= 3.5) { const n = tune[i % 16]; if (n) synth.qin(bgm, { at, note: at >= L3 ? n.replace(/\d/, (d) => String(+d + 1)) : n, dur: 0.35, gain: at >= L3 ? 0.045 : 0.06, bright: 0.85, vibrato: 0, pan: 0.2 }); }
    if (at >= L2 && i % 2 === 1) synth.qin(bgm, { at: at + 0.134, note: 'G5', dur: 0.2, gain: 0.03, bright: 0.95, vibrato: 0, pan: -0.3 });
  });
  ['C3', 'G3', 'C4', 'E4', 'G4', 'C5'].forEach((note, i) => synth.qin(bgm, { at: ARRIVE + i * 0.04, note, dur: 1.9, gain: 0.07, bright: 0.75, vibrato: 0, pan: -0.3 + i * 0.12 }));
  synth.qin(bgm, { at: ARRIVE, note: 'C2', dur: 1.9, gain: 0.17, bright: 0.3, vibrato: 0 });
  synth.reverb(bgm, { mix: 0.18, size: 0.7 });
  synth.writeWav(bgm, out);
  return { grid };
}

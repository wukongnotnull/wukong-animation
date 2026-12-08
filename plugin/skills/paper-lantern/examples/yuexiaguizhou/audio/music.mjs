// 配乐：月夜的拨弦（synth.qin），A 小调五声，60 BPM，留白多；灯亮前只有低音的长音，灯亮后高音一句句慢慢落下，
// 小船过桥时加一串下行的轻音，定版落一个空灵的五度和弦。混响中等，像在屋里听。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 60, meter: [4, 4], offset: 0.5, sections: [{ name: '未亮', start: 0.5, end: 3.5 }, { name: '灯亮', start: 3.5, end: 7.5 }, { name: '归舟', start: 7.5, end: 11.5 }, { name: '月下', start: 11.5, end: duration }], hits: [{ name: '定版', at: 13.8 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const bass = ['A1', 'F2', 'C2', 'G1'];
  const melody = ['E5', 'D5', 'C5', 'A4', 'G4', 'A4', 'C5', 'D5', 'E5', 'G5', 'E5', 'D5'];
  beats.forEach((at, i) => {
    if (at > 13.7) return;
    if (i % 4 === 0) synth.qin(bgm, { at, note: bass[(i / 4) % bass.length], dur: 4.5, gain: 0.18, bright: 0.25, vibrato: 0.2, pan: -0.1 });
    if (at > 3.4 && i % 1 === 0) synth.qin(bgm, { at: at + (i % 2 ? 0.25 : 0), note: melody[i % melody.length], dur: 2.4, gain: 0.08, bright: 0.6, vibrato: 0.45, slide: i % 5 === 0 ? -1 : 0, pan: 0.2 });
  });
  ['A5', 'G5', 'E5', 'D5', 'C5', 'A4'].forEach((note, i) => synth.qin(bgm, { at: 9.2 + i * 0.18, note, dur: 1.2, gain: 0.05, bright: 0.85, vibrato: 0.1, pan: 0.3 - i * 0.1 }));
  for (const [n, g] of [['A1', 0.2], ['E3', 0.09], ['A3', 0.09], ['E4', 0.08], ['B4', 0.06], ['E5', 0.05]]) synth.qin(bgm, { at: 13.8, note: n, dur: 3, gain: g, bright: 0.55, vibrato: 0.3 });
  synth.reverb(bgm, { mix: 0.32, size: 0.8, damp: 0.45 });
  synth.writeWav(bgm, out);
  return { grid };
}

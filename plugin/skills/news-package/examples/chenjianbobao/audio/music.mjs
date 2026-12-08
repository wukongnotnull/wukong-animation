// 配乐：新闻片头式的拨弦——开头一组上行号角音型，随后是稳定的八分音符低音脉冲，G 大调，120 BPM；收尾再奏一次号角音型落在主和弦。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 120, meter: [4, 4], offset: 0.5, sections: [{ name: '片头', start: 0.5, end: 3.5 }, { name: '主画面', start: 3.5, end: 8.5 }, { name: '天气', start: 8.5, end: 12.5 }, { name: '收尾', start: 12.5, end: duration }], hits: [{ name: '定版', at: 2.5 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const fanfare = (at) => ['G4', 'B4', 'D5', 'G5'].forEach((note, i) => { synth.qin(bgm, { at: at + i * 0.25, note, dur: i === 3 ? 1.6 : 0.5, gain: 0.16, bright: 0.9, vibrato: 0 }); synth.qin(bgm, { at: at + i * 0.25, note: ['G3', 'B3', 'D4', 'G4'][i], dur: i === 3 ? 1.6 : 0.5, gain: 0.1, bright: 0.6, vibrato: 0 }); });
  fanfare(0.5);
  fanfare(13.5);
  beats.forEach((at, i) => {
    if (at < 2.4 || at > duration - 1.6) return;
    const root = ['G2', 'G2', 'E2', 'E2', 'C2', 'C2', 'D2', 'D2'][(i >> 1) % 8];
    synth.qin(bgm, { at, note: root, dur: 0.45, gain: 0.15, bright: 0.45, vibrato: 0 });
    synth.qin(bgm, { at: at + 0.25, note: root, dur: 0.3, gain: 0.09, bright: 0.45, vibrato: 0 });
    if (i % 4 === 2) synth.qin(bgm, { at, note: ['D5', 'B4', 'C5', 'A4'][(i >> 2) % 4], dur: 0.9, gain: 0.07, bright: 0.85, vibrato: 0, pan: 0.3 });
  });
  synth.qin(bgm, { at: 14.5, note: 'G2', dur: 1.5, gain: 0.2, bright: 0.4, vibrato: 0 });
  synth.reverb(bgm, { mix: 0.18, size: 0.7 });
  synth.writeWav(bgm, out);
  return { grid };
}

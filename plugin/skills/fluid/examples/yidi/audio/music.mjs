// 配乐：舒缓的长音与零星高音，G 大调五声，60 BPM，大混响。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 60, meter: [4, 4], offset: 0.6, sections: [{ name: '靛蓝', start: 0.6, end: 3.5 }, { name: '朱红', start: 3.5, end: 7.5 }, { name: '相混', start: 7.5, end: 11 }, { name: '成字', start: 11, end: duration }], hits: [{ name: '朱红', at: 5.0 }, { name: '金黄', at: 8.2 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const mel = ['G4', 'B4', 'D5', 'E5', 'D5', 'B4', 'A4', 'G4', 'E4', 'G4', 'A4', 'B4', 'D5', 'G5'];
  beats.forEach((at, i) => {
    if (at > duration - 2.5) return;
    synth.qin(bgm, { at, note: mel[i % mel.length], dur: 2.4, gain: 0.12, bright: 0.6, vibrato: 0.2 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: i % 8 ? 'E2' : 'G2', dur: 4, gain: 0.15, bright: 0.3 });
  });
  synth.reverb(bgm, { mix: 0.5, size: 0.95 });
  synth.writeWav(bgm, out);
  return { grid };
}

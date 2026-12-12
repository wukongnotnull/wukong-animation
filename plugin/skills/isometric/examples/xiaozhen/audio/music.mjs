// 配乐：明快的木琴式拨弦，C 大调，108 BPM，短混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 108, meter: [4, 4], offset: 0.2, sections: [{ name: '底座', start: 0.2, end: 3.5 }, { name: '长出来', start: 3.5, end: 7.5 }, { name: '早班车', start: 7.5, end: 11.5 }, { name: '片名', start: 11.5, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const mel = ['C5', 'E5', 'G5', 'E5', 'A5', 'G5', 'E5', 'D5', 'F5', 'A5', 'G5', 'E5', 'D5', 'E5', 'C5', 'G4'];
  const bass = ['C3', 'A2', 'F2', 'G2'];
  beats.forEach((at, i) => {
    if (at > duration - 1.2) return;
    if (i >= 4) synth.qin(bgm, { at, note: mel[i % mel.length], dur: 0.6, gain: 0.09, bright: 0.85, vibrato: 0 });
    if (i % 2 === 1 && i >= 8) synth.qin(bgm, { at: at + 0.14, note: mel[(i + 2) % mel.length], dur: 0.4, gain: 0.04, bright: 0.9, vibrato: 0, pan: 0.4 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: bass[(i / 4) % 4], dur: 1.8, gain: 0.14, bright: 0.35, vibrato: 0 });
  });
  synth.qin(bgm, { at: duration - 1.4, note: 'C3', dur: 1.3, gain: 0.12, bright: 0.4, vibrato: 0 });
  synth.qin(bgm, { at: duration - 1.4, note: 'C5', dur: 1.3, gain: 0.08, bright: 0.8, vibrato: 0 });
  synth.reverb(bgm, { mix: 0.2, size: 0.5 });
  synth.writeWav(bgm, out);
  return { grid };
}

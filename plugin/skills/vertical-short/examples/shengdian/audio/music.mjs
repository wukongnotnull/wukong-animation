// 配乐：明快的电子拨弦与拍手，C 大调，128 BPM，短混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration), sr = bgm.sr, r = synth.rng(72);
  const grid = { bpm: 128, meter: [4, 4], offset: 0.2, sections: [{ name: '问题', start: 0.2, end: 3.5 }, { name: '技巧一', start: 3.5, end: 7.5 }, { name: '技巧二', start: 7.5, end: 11.5 }, { name: '技巧三', start: 11.5, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const clap = (at) => { const a = Math.floor(at * sr); let p = 0; for (let i = 0; i < sr * 0.12 && a + i < bgm.L.length; i++) { const x = r() * 2 - 1, hp = x - p; p = x; const v = hp * Math.exp(-i / sr * 35) * 0.1; bgm.L[a + i] += v; bgm.R[a + i] += v; } };
  const bass = ['C3', 'A2', 'F2', 'G2'], mel = ['E5', 'G5', 'C6', 'G5', 'A5', 'E5', 'C5', 'E5', 'F5', 'A5', 'C6', 'A5', 'G5', 'D5', 'B4', 'D5'];
  beats.forEach((at, i) => {
    if (at > duration - 0.8) return;
    synth.qin(bgm, { at, note: bass[Math.floor(i / 4) % 4], dur: 0.4, gain: 0.13, bright: 0.4, vibrato: 0 });
    synth.qin(bgm, { at: at + 0.01, note: mel[i % 16], dur: 0.3, gain: 0.055, bright: 0.9, vibrato: 0 });
    if (i % 2 === 1) clap(at);
  });
  synth.reverb(bgm, { mix: 0.15, size: 0.4 });
  synth.writeWav(bgm, out);
  return { grid };
}

// 配乐：四拍电子节奏（底鼓、拍手、低音、高音琶音，全部自制合成），A 小调，120 BPM，短混响。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration), sr = bgm.sr, r = synth.rng(65);
  const grid = { bpm: 120, meter: [4, 4], offset: 0.2, sections: [{ name: '三个词', start: 0.2, end: 3.5 }, { name: '亮相', start: 3.5, end: 7.5 }, { name: '打开', start: 7.5, end: 11.5 }, { name: '名字', start: 11.5, end: duration }], hits: [{ name: '名字', at: 12.2 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const kick = (at, g = 0.5) => { const a = Math.floor(at * sr); for (let i = 0; i < sr * 0.3 && a + i < bgm.L.length; i++) { const t = i / sr, v = Math.sin(2 * Math.PI * (50 + 90 * Math.exp(-t * 30)) * t) * Math.exp(-t * 9) * g; bgm.L[a + i] += v; bgm.R[a + i] += v; } };
  const clap = (at, g = 0.12) => { const a = Math.floor(at * sr); let p = 0; for (let i = 0; i < sr * 0.15 && a + i < bgm.L.length; i++) { const x = r() * 2 - 1, hp = x - p; p = x; const v = hp * Math.exp(-i / sr * 30) * g; bgm.L[a + i] += v; bgm.R[a + i] += v * 0.9; } };
  const bass = ['A1', 'A1', 'F1', 'G1'], arp = ['A4', 'C5', 'E5', 'A5', 'G4', 'C5', 'E5', 'G5'];
  beats.forEach((at, i) => {
    if (at > duration - 0.6) return;
    kick(at, i === 24 ? 0.7 : 0.45);
    if (i % 2 === 1) clap(at);
    synth.qin(bgm, { at, note: bass[Math.floor(i / 4) % 4], dur: 0.45, gain: 0.14, bright: 0.3, vibrato: 0 });
    if (i >= 6) { synth.qin(bgm, { at, note: arp[i % 8], dur: 0.25, gain: 0.04, bright: 0.95, vibrato: 0 }); synth.qin(bgm, { at: at + 0.25, note: arp[(i + 3) % 8], dur: 0.2, gain: 0.03, bright: 0.95, vibrato: 0 }); }
  });
  synth.reverb(bgm, { mix: 0.15, size: 0.4 });
  synth.writeWav(bgm, out);
  return { grid };
}

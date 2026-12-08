// 配乐：手作感的轻快拨弦，G 大调，96 BPM。低音每拍一下、高音五声音阶跳着走，
// 后半拍一声木质的「笃」像在桌上按纸；撕纸时退到只剩低音，最后收在主音。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = {
    bpm: 96, meter: [4, 4], offset: 0.3,
    sections: [{ name: '标题', start: 0, end: 3.5 }, { name: '贴', start: 3.5, end: 7.5 }, { name: '撕', start: 7.5, end: 10.5 }, { name: '收', start: 10.5, end: duration }],
    hits: [{ name: '标题', at: 0.55 }, { name: '撕', at: 8.1 }],
  };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['G5', 'B5', 'D6', 'B5', 'A5', 'G5', 'E5', 'D5', 'E5', 'G5', 'A5', 'B5', 'D6', 'E6', 'D6', 'B5'];
  const bass = ['G2', 'G2', 'E2', 'E2', 'C3', 'C3', 'D3', 'D3'];
  beats.forEach((at, i) => {
    if (at > 14.2) return;
    const quiet = at >= 8.0 && at < 9.6;
    synth.qin(bgm, { at, note: bass[Math.floor(i / 2) % bass.length], dur: 0.6, gain: 0.15, bright: 0.5, vibrato: 0 });
    if (quiet) return;
    synth.qin(bgm, { at: at + (i % 4 === 3 ? 0.31 : 0), note: tune[i % tune.length], dur: 0.35, gain: 0.09, bright: 0.85, vibrato: 0, pan: i % 2 ? 0.25 : -0.25 });
    if (i % 2) synth.knock(bgm, { at: at + 0.31, gain: 0.05, seed: i });
  });
  synth.qin(bgm, { at: 14.3, note: 'G2', dur: 1, gain: 0.18, bright: 0.5 });
  synth.qin(bgm, { at: 14.3, note: 'G5', dur: 1, gain: 0.1, bright: 0.85 });
  synth.qin(bgm, { at: 14.3, note: 'D6', dur: 1, gain: 0.07, bright: 0.85 });
  synth.reverb(bgm, { mix: 0.15, size: 0.5 });
  synth.writeWav(bgm, out);
  return { grid };
}

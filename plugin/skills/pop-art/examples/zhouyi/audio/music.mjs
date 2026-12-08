// 配乐：闹钟被拍掉之后才进来的轻快拨弦，C 大调，120 BPM，切分；低音每拍一下，后半拍一声轻「笃」。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 120, meter: [4, 4], offset: 5.6, sections: [{ name: '闹钟', start: 0, end: 5.6 }, { name: '起床', start: 5.6, end: 8 }, { name: '咖啡', start: 8, end: 11.5 }, { name: '早', start: 11.5, end: duration }], hits: [{ name: '啪', at: 5.6 }, { name: '早', at: 12.7 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['C5', 'E5', 'G5', 'E5', 'A5', 'G5', 'E5', 'D5', 'C5', 'D5', 'E5', 'G5', 'C6', 'A5', 'G5', 'E5'];
  const bass = ['C3', 'C3', 'A2', 'A2', 'F2', 'F2', 'G2', 'G2'];
  beats.forEach((at, i) => {
    if (at < 5.6 || at > 14) return;
    synth.qin(bgm, { at, note: bass[Math.floor(i / 2) % bass.length], dur: 0.5, gain: 0.16, bright: 0.55 });
    synth.qin(bgm, { at: at + (i % 2 ? 0.25 : 0), note: tune[i % tune.length], dur: 0.35, gain: 0.11, bright: 0.95, vibrato: 0 });
    if (i % 2) synth.knock(bgm, { at: at + 0.25, gain: 0.06, seed: i });
  });
  synth.qin(bgm, { at: 12.7, note: 'C6', dur: 1.6, gain: 0.14, bright: 0.9, vibrato: 0.2 });
  synth.qin(bgm, { at: 12.7, note: 'G5', dur: 1.6, gain: 0.11, bright: 0.9 });
  synth.qin(bgm, { at: 14, note: 'C3', dur: 1, gain: 0.2, bright: 0.5 });
  synth.qin(bgm, { at: 14, note: 'C5', dur: 1, gain: 0.12, bright: 0.9 });
  synth.reverb(bgm, { mix: 0.18, size: 0.6 });
  synth.writeWav(bgm, out);
  return { grid };
}

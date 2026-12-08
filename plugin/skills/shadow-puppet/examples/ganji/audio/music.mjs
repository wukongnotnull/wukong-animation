// 配乐：板鼓般的敲击（一板三眼，重拍一下、眼上轻点）与五声音阶的拨弦，D 宫调，100 BPM；灯暗时收住。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 100, meter: [4, 4], offset: 0.6, sections: [{ name: '开场', start: 0.6, end: 4 }, { name: '走', start: 4, end: 8 }, { name: '鸡', start: 8, end: 11.5 }, { name: '作揖', start: 11.5, end: duration }], hits: [{ name: '作揖', at: 13.2 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['D5', 'E5', 'F#5', 'A5', 'F#5', 'E5', 'D5', 'B4', 'A4', 'B4', 'D5', 'E5', 'F#5', 'E5', 'D5', 'A4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.6) return;
    const fade = at > 13.8 ? 0.6 : 1;
    synth.knock(bgm, { at, gain: (i % 4 === 0 ? 0.42 : 0.16) * fade, seed: 10 + (i % 4) });
    if (i % 2 === 1) synth.knock(bgm, { at: at + 0.3, gain: 0.08 * fade, seed: 20 + i });
    if (at < 1.8) return;
    synth.qin(bgm, { at, note: tune[i % tune.length], dur: 0.9, gain: 0.14 * fade, bright: 0.75, vibrato: 0.15 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: i % 8 ? 'A2' : 'D3', dur: 1.8, gain: 0.16 * fade, bright: 0.4 });
  });
  synth.qin(bgm, { at: duration - 1.5, note: 'D4', dur: 1.5, gain: 0.16, bright: 0.5, vibrato: 0.4 });
  synth.reverb(bgm, { mix: 0.22, size: 0.6 });
  synth.writeWav(bgm, out);
  return { grid };
}

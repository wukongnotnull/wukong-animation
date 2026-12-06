// 配乐：急促的芯片节奏，F 大调，160 BPM；每个小游戏一段，过关后加速。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 160, meter: [4, 4], offset: 0.1, sections: [{ name: '准备', start: 0.1, end: 3 }, { name: '接住', start: 3, end: 7.5 }, { name: '按下', start: 7.5, end: 11.5 }, { name: '过关', start: 11.5, end: duration }], hits: [{ name: '接住', at: 6.4 }, { name: '按下', at: 9.9 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['F5', 'A5', 'C6', 'A5', 'G5', 'E5', 'C5', 'E5'];
  beats.forEach((at, i) => {
    if (at > duration - 1) return;
    const fast = at > 11.5;
    synth.qin(bgm, { at, note: tune[i % tune.length], dur: 0.15, gain: 0.11, bright: 1, vibrato: 0 });
    if (fast) synth.qin(bgm, { at: at + 0.19, note: tune[(i + 4) % tune.length], dur: 0.12, gain: 0.09, bright: 1 });
    synth.knock(bgm, { at, gain: i % 2 ? 0.08 : 0.16, seed: i });
  });
  synth.writeWav(bgm, out);
  return { grid };
}

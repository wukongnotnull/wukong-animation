// 配乐：明亮跳跃的拨弦，A 大调五声，96 BPM；每拍一点，像点彩一样一颗颗落下。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 96, meter: [4, 4], offset: 0.3, sections: [{ name: '天空', start: 0.3, end: 4 }, { name: '花坛', start: 4, end: 8 }, { name: '大树', start: 8, end: 11.5 }, { name: '标题', start: 11.5, end: duration }], hits: [{ name: '标题', at: 12.4 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const pool = ['A4', 'C#5', 'E5', 'F#5', 'B4', 'E4', 'A5', 'C#5'];
  beats.forEach((at, i) => {
    if (at > duration - 1.5) return;
    synth.qin(bgm, { at, note: pool[(i * 3) % pool.length], dur: 0.9, gain: 0.14, bright: 0.9, vibrato: 0, pan: Math.sin(i * 1.7) * 0.5 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: i % 8 ? 'E3' : 'A2', dur: 2, gain: 0.16, bright: 0.4 });
  });
  synth.reverb(bgm, { mix: 0.25 });
  synth.writeWav(bgm, out);
  return { grid };
}

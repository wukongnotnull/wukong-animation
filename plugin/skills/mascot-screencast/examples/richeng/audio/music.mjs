// 配乐：轻快的拨弦，D 大调，112 BPM，干净明亮。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 112, meter: [4, 4], offset: 0.2, sections: [{ name: '招呼', start: 0.2, end: 3.5 }, { name: '点按钮', start: 3.5, end: 7.5 }, { name: '输入', start: 7.5, end: 11.5 }, { name: '完成', start: 11.5, end: duration }], hits: [{ name: '按下', at: 5.9 }, { name: '保存', at: 10.9 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['D5', 'F#5', 'A5', 'F#5', 'E5', 'D5', 'B4', 'A4'];
  beats.forEach((at, i) => {
    if (at > duration - 1.2) return;
    if (i % 2 === 0) synth.qin(bgm, { at, note: tune[(i / 2) % tune.length], dur: 0.6, gain: 0.13, bright: 0.85 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: i % 8 ? 'A2' : 'D3', dur: 1.4, gain: 0.13, bright: 0.45 });
  });
  synth.reverb(bgm, { mix: 0.15 });
  synth.writeWav(bgm, out);
  return { grid };
}

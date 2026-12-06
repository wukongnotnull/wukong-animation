// 配乐：轻快的拨弦，D 大调五声，108 BPM，像小镇的清晨。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 108, meter: [4, 4], offset: 0.2, sections: [{ name: '地块', start: 0.2, end: 4 }, { name: '种植烘焙', start: 4, end: 8 }, { name: '运输', start: 8, end: 11.5 }, { name: '说明', start: 11.5, end: duration }], hits: [{ name: '到店', at: 11.4 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['D5', 'B4', 'A4', 'F#4', 'A4', 'B4', 'D5', 'E5'];
  beats.forEach((at, i) => {
    if (at > duration - 1.2) return;
    if (i % 2 === 0) synth.qin(bgm, { at, note: tune[(i / 2) % tune.length], dur: 1, gain: 0.15, bright: 0.85, vibrato: 0 });
    if (i % 4 === 0) synth.qin(bgm, { at, note: i % 8 ? 'A2' : 'D3', dur: 1.8, gain: 0.15, bright: 0.45 });
  });
  synth.reverb(bgm, { mix: 0.18 });
  synth.writeWav(bgm, out);
  return { grid };
}

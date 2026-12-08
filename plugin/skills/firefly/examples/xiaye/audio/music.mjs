// 配乐：轻柔的长音铺底，F 大调，56 BPM。两三个微失谐的正弦长音慢起慢收，像夜里的空气；
// 第一只萤火亮起时（0.8 秒）一声很轻的高音；同步闪烁的两道波（9.7、10.9 秒）各一串上行的拨弦；
// 光点飞近镜头时（12.1 秒起）和弦慢慢升到主和弦，题字时收住。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration), sr = bgm.sr;
  const grid = { bpm: 56, meter: [4, 4], offset: 0, sections: [{ name: '初亮', start: 0, end: 4 }, { name: '光点', start: 4, end: 8 }, { name: '同步', start: 8, end: 12 }, { name: '飞近', start: 12, end: duration }], hits: [{ name: '初亮', at: 0.8 }, { name: '同步', at: 9.7 }, { name: '飞近', at: 12.1 }] };
  synth.grid({ ...grid, duration });
  const pad = (at, len, note, gain, pan = 0) => {
    const f = synth.freq(note), a = Math.floor(at * sr), n = Math.floor(len * sr), det = [0.996, 1.003];
    for (let i = 0; i < n; i++) {
      const t = i / sr, env = Math.min(1, t / 2) * Math.min(1, (len - t) / 2), j = a + i;
      if (j >= bgm.L.length) break;
      const v = (Math.sin(2 * Math.PI * f * det[0] * t) + Math.sin(2 * Math.PI * f * det[1] * t + 1.1) + 0.12 * Math.sin(6 * Math.PI * f * t)) * 0.5 * env * gain * (1 + 0.1 * Math.sin(2 * Math.PI * 0.17 * t + f));
      bgm.L[j] += v * (1 - pan) * 0.7; bgm.R[j] += v * (1 + pan) * 0.7;
    }
  };
  const chords = [[0, ['F3', 'C4', 'A4']], [4, ['D3', 'A3', 'F4']], [8, ['Bb2', 'F3', 'D4']], [12, ['C3', 'G3', 'E4']]];
  chords.forEach(([at, ch]) => ch.forEach((note, k) => pad(at + 0.05, at === 12 ? 2.4 : 4.8, note, 0.05 - k * 0.008, -0.35 + k * 0.35)));
  ['F3', 'C4', 'F4', 'A4'].forEach((note, k) => pad(13.6, duration - 13.6, note, 0.045 - k * 0.006, -0.3 + k * 0.2));
  synth.qin(bgm, { at: 0.8, note: 'C6', dur: 2.6, gain: 0.05, bright: 0.9, vibrato: 0, pan: -0.2 });
  synth.qin(bgm, { at: 2.7, note: 'A5', dur: 2.2, gain: 0.04, bright: 0.9, vibrato: 0, pan: -0.1 });
  [9.7, 10.9].forEach((at, w) => ['F5', 'A5', 'C6', 'F6'].forEach((note, i) => synth.qin(bgm, { at: at + i * 0.18, note, dur: 1.8, gain: 0.045 - w * 0.005, bright: 0.85, vibrato: 0, pan: -0.5 + i * 0.33 })));
  synth.qin(bgm, { at: 13.4, note: 'F5', dur: 2.0, gain: 0.05, bright: 0.8, vibrato: 0 });
  synth.reverb(bgm, { mix: 0.42, size: 0.95 });
  synth.writeWav(bgm, out);
  return { grid };
}

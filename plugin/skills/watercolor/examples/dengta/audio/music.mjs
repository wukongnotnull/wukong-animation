// 配乐：舒展的拨弦，F 大调五声，76 BPM，像海风一样起伏；灯亮时一个高音。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 76, meter: [4, 4], offset: 0.4, sections: [{ name: '天海', start: 0.4, end: 4 }, { name: '灯塔', start: 4, end: 8 }, { name: '帆船', start: 8, end: 11.5 }, { name: '落款', start: 11.5, end: duration }], hits: [{ name: '灯亮', at: 11.7 }] };
  const { bars } = synth.grid({ ...grid, duration });
  const arps = [['F3', 'C4', 'A4'], ['D3', 'A3', 'F4'], ['A#2', 'F3', 'D4'], ['C3', 'G3', 'E4']];
  bars.forEach((at, i) => {
    if (at > duration - 2) return;
    arps[i % arps.length].forEach((note, k) => synth.qin(bgm, { at: at + k * 0.4, note, dur: 3, gain: 0.18, bright: 0.5, vibrato: 0.2, pan: (k - 1) * 0.3 }));
  });
  synth.qin(bgm, { at: 11.7, note: 'C5', dur: 3.5, gain: 0.22, bright: 0.7 });
  synth.reverb(bgm, { mix: 0.35, size: 0.85 });
  synth.writeWav(bgm, out);
  return { grid };
}

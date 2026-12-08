// 配乐：俏皮的电子小曲，F 大调，120 BPM。方波短音的旋律 + 一跳一跳的低音；反应镜头整段停掉（笑点前的停顿），
// 喷泡泡时以快速的上行琶音回来，定格那一刻戛然而止，落一个下滑的「搞笑落点」。
import { tone } from './tones.mjs';

export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 120, meter: [4, 4], offset: 0.2, sections: [{ name: '漏液', start: 0.2, end: 4 }, { name: '拍管子', start: 4, end: 8 }, { name: '反应', start: 8, end: 11 }, { name: '喷', start: 11, end: duration }], hits: [{ name: '喷', at: 11.5 }, { name: '定格', at: 13.4 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const F = (n) => synth.freq(n);
  const tune = ['A4', 'C5', 'F5', 'C5', 'D5', 'C5', 'A4', 'G4', 'A4', 'C5', 'G5', 'F5', 'E5', 'C5', 'D5', 'E5'];
  const bass = ['F2', 'F2', 'C3', 'F2', 'D2', 'D2', 'A2', 'D2', 'Bb1', 'Bb1', 'F2', 'Bb1', 'C2', 'C2', 'G2', 'C3'];
  beats.forEach((at, i) => {
    if (at < 7.9) {
      synth.qin(bgm, { at, note: bass[i % 16], dur: 0.35, gain: 0.2, bright: 0.85, vibrato: 0 });
      if (i % 2 === 1) tone(bgm, { at, f0: F(tune[(i >> 1) % 16]), dur: 0.16, gain: 0.07, type: 'square', pan: 0.2 });
      if (i % 4 === 3) tone(bgm, { at: at + 0.25, f0: F(tune[(i + 5) % 16]) * 2, dur: 0.1, gain: 0.04, type: 'tri', pan: -0.3 });
    }
    // 喷泡泡后：快速琶音（每半拍），定格前停
    if (at >= 11.6 && at < 13.3) for (const h of [0, 0.25]) tone(bgm, { at: at + h, f0: F(['F4', 'A4', 'C5', 'F5', 'A5', 'C6'][(i * 2 + (h ? 1 : 0)) % 6]), dur: 0.12, gain: 0.06, type: 'square' });
    if (at >= 11.6 && at < 13.3) synth.qin(bgm, { at, note: i % 2 ? 'C3' : 'F2', dur: 0.3, gain: 0.18, bright: 0.85, vibrato: 0 });
  });
  // 反应镜头前收住：一个上扬的问号音
  tone(bgm, { at: 7.9, f0: F('C5'), f1: F('G5'), dur: 0.25, gain: 0.07, type: 'tri' });
  // 定格：下滑的落点（带颤音）+ 三下收尾
  tone(bgm, { at: 13.4, f0: F('A4'), f1: F('D4'), dur: 0.9, gain: 0.09, type: 'square', vib: 0.6, vrate: 7 });
  ['C5', 'G4', 'C4'].forEach((n, k) => tone(bgm, { at: 14.35 + k * 0.14, f0: F(n), dur: 0.12, gain: 0.08, type: 'square' }));
  synth.reverb(bgm, { mix: 0.18, size: 0.5 });
  synth.writeWav(bgm, out);
  return { grid };
}

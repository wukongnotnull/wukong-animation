// 音效：滴液「啵」、拍管子「当」+ 晃动、球球瞪眼三下「哔」、喷泡泡的嘶声与一串小泡破声。
import { tone, hiss } from './tones.mjs';

export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  // 滴液：每 0.8 秒一滴，第二下拍管子后停
  for (let t = 0.5; t < cues['拍二'][0]; t += 0.8) tone(fx, { at: t, f0: 700, f1: 1700, dur: 0.07, gain: 0.12, type: 'sine', pan: 0.3 });
  // 拍管子：金属「当」+ 晃动的「嗡嗡」
  for (const c of ['拍一', '拍二']) {
    const at = cues[c][0];
    synth.knock(fx, { at, gain: 0.35, seed: Math.round(at * 10) });
    tone(fx, { at, f0: 233, dur: 0.5, gain: 0.08, type: 'sine', release: 0.4 });
    tone(fx, { at, f0: 351, dur: 0.35, gain: 0.05, type: 'sine', release: 0.3 });
    tone(fx, { at: at + 0.05, f0: 180, dur: 0.4, gain: 0.05, type: 'tri', vib: 1.5, vrate: 16 });
  }
  // 瞪眼：三下越来越高的「哔」
  ['瞪一', '瞪二', '瞪三'].forEach((c, i) => tone(fx, { at: cues[c][0], f0: 520 * 1.26 ** i, f1: 620 * 1.26 ** i, dur: 0.11, gain: 0.1, type: 'square' }));
  // 喷：嘶 + 小泡破声
  const b = cues['喷'][0];
  hiss(fx, { at: b, dur: 1.2, gain: 0.25, lp: 0.35, rng: synth.rng });
  tone(fx, { at: b, f0: 160, f1: 60, dur: 0.25, gain: 0.25, type: 'sine' });
  const r = synth.rng(11);
  for (let i = 0; i < 26; i++) { const at = b + 0.1 + i * 0.065 + r() * 0.03; if (at < cues['定格'][0]) tone(fx, { at, f0: 600 + r() * 900, f1: 2200, dur: 0.045, gain: 0.06, type: 'sine', pan: r() * 1.2 - 0.6 }); }
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

// 音效：书生喘气、「嗖」（时间轴跳年代）、「咚」（捣树皮）、捞纸浆的水声、「叮」（一张纸）、片尾盖印。
import { tone, hiss } from './tones.mjs';

export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  // 喘气：两下短促的气声
  for (const at of [0.6, 1.25, 1.9]) hiss(fx, { at, dur: 0.28, gain: 0.08, lp: 0.18, seed: Math.round(at * 10), rng: synth.rng });
  // 嗖：噪声 + 下滑的哨音
  for (const c of ['嗖一', '嗖二']) {
    const at = cues[c][0];
    hiss(fx, { at, dur: 0.45, gain: 0.22, lp: 0.5, seed: Math.round(at * 7), rng: synth.rng });
    tone(fx, { at, f0: 1800, f1: 500, dur: 0.35, gain: 0.07, type: 'sine', release: 0.2 });
  }
  // 咚：捣三下
  for (const c of ['咚一', '咚二', '咚三']) { synth.knock(fx, { at: cues[c][0], gain: 0.45, seed: Math.round(cues[c][0] * 10) }); tone(fx, { at: cues[c][0], f0: 120, f1: 70, dur: 0.18, gain: 0.12, type: 'sine' }); }
  // 捞纸浆：入水一声 + 水声
  const [d0, d1] = cues['捞'];
  synth.water(fx, { from: d0 - 0.05, to: d1 + 0.6, gain: 0.18, fade: 0.2, drops: 6, seed: 4 });
  tone(fx, { at: d0, f0: 300, f1: 900, dur: 0.12, gain: 0.06, type: 'sine' });
  // 叮
  synth.qin(fx, { at: cues['叮'][0], note: 'E6', dur: 1.4, gain: 0.16, bright: 1, vibrato: 0 });
  tone(fx, { at: cues['叮'][0], f0: 2637, dur: 0.9, gain: 0.05, type: 'sine', release: 0.8 });
  // 片尾盖印
  synth.knock(fx, { at: cues['完'][0] + 0.12, gain: 0.4 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

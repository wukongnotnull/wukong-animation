// 音效：三次扫屏的呼声（带通噪声由低扫高）、字幕条滑入的两声轻笃、柱状图逐根到位的四声叮、定版的一声低音。
export default async function ({ synth, duration, outDir, cues }) {
  const fx = synth.buffer(duration);
  // 扫屏：切点前后各半秒
  for (const [n, c] of [3.5, 8.5, 12.5].entries()) {
    const r = synth.rng(31 + n);
    let lp = 0, bp = 0;
    for (let i = Math.floor((c - 0.5) * fx.sr); i < Math.floor((c + 0.5) * fx.sr); i++) {
      const x = (i / fx.sr - (c - 0.5)), env = Math.sin(Math.PI * x) ** 2, f = 0.02 + 0.25 * x;
      lp += ((r() * 2 - 1) - lp) * f;
      bp += (lp - bp) * 0.5;
      const v = (lp - bp * 0.6) * env * 0.5;
      fx.L[i] += v * (1 - x * 0.6);
      fx.R[i] += v * (0.4 + x * 0.6);
    }
  }
  const [a] = cues['字幕条'];
  synth.knock(fx, { at: a + 0.15, gain: 0.16, seed: 2 });
  synth.knock(fx, { at: a + 0.55, gain: 0.1, seed: 3 });
  const [b0, b1] = cues['柱状'];
  ['D5', 'C5', 'B4', 'G5'].forEach((note, i) => synth.qin(fx, { at: b0 + 0.25 + (i * (b1 - b0)) / 5, note, dur: 0.6, gain: 0.12, bright: 0.9, vibrato: 0 }));
  synth.qin(fx, { at: 2.5, note: 'G1', dur: 1.2, gain: 0.22, bright: 0.3, vibrato: 0 });
  return [{ file: synth.writeWav(fx, `${outDir}/sfx.wav`), start: 0, gain: 0 }];
}

// 配乐：干净的敲击节拍，112.5 BPM（一拍正好 16 帧），每拍一记重鼓，二、四拍加一层噪声军鼓，半拍处轻击；
// 低音根音跟拍，重音词（做、走、开始）压一记和弦。鼓和噪声都由合成器现算，不用采样。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = {
    bpm: 112.5, meter: [4, 4], offset: 0.266667,
    sections: [{ name: '别等', start: 0.266667, end: 4.533333 }, { name: '想到就做', start: 4.533333, end: 7.733333 }, { name: '一步', start: 7.733333, end: 10.933333 }, { name: '也算', start: 10.933333, end: 14.133333 }, { name: '开始', start: 14.133333, end: duration }],
    hits: [{ name: '开始', at: 15.2 }],
  };
  const { beats } = synth.grid({ ...grid, duration });
  // 一小段带衰减的高通噪声：军鼓的沙声、半拍的镲
  const r = synth.rng(84);
  const noise = (at, dur, gain, cut) => {
    const a = 1 - Math.exp((-2 * Math.PI * cut) / bgm.sr), s0 = Math.floor(at * bgm.sr);
    let y = 0;
    for (let i = 0; i < dur * bgm.sr && s0 + i < bgm.L.length; i++) {
      const x = r() * 2 - 1;
      y += a * (x - y);
      const v = (x - y) * Math.exp((-i / bgm.sr) * (5 / dur)) * gain;
      bgm.L[s0 + i] += v;
      bgm.R[s0 + i] += v;
    }
  };
  const b = 60 / grid.bpm, roots = ['E2', 'E2', 'G2', 'A2'];
  noise(0.0, 0.05, 0.1, 6000);
  noise(0.133333, 0.05, 0.14, 6000);
  beats.forEach((at, i) => {
    if (i > 28) return; // 「开始」落定后只留余音
    synth.knock(bgm, { at, gain: 0.55, seed: i });
    if (i % 2 === 1) noise(at, 0.16, 0.2, 1800);
    noise(at + b / 2, 0.04, 0.09, 7000);
    synth.qin(bgm, { at, note: roots[(i >> 2) % 4], dur: 0.4, gain: 0.2, bright: 0.5, vibrato: 0 });
  });
  for (const i of [10, 13, 18, 19]) ['E4', 'B4', 'E5'].forEach((note) => synth.qin(bgm, { at: beats[i], note, dur: 0.5, gain: 0.1, bright: 1, vibrato: 0 }));
  ['E2', 'E3', 'B3', 'E4', 'G#4', 'B4'].forEach((note, j) => synth.qin(bgm, { at: 15.2 + j * 0.01, note, dur: 2.4, gain: 0.14, bright: 0.9, vibrato: 0.2 }));
  synth.writeWav(bgm, out);
  return { grid };
}

// 配乐：机械节拍感的打击乐与低音，120 BPM（一拍 15 帧），首拍 0.5s，与画面的节拍步进一致。
// 清晨只有钟摆般的嘀嗒，正午机器全开（底鼓、金属撞击、踩镲、八分音符低音），钟面段只剩嘀嗒与低音，傍晚归于几声拨弦。
// 打击乐都是直接写进 synth.buffer 的短音：底鼓是下滑的正弦，金属声是几个非谐分音，踩镲是一阶高通噪声。
function put(buf, at, dur, fn, pan = 0) {
  const sr = buf.sr, s0 = Math.floor(at * sr), n = Math.floor(dur * sr);
  for (let i = 0; i < n && s0 + i < buf.L.length; i++) { const v = fn(i / sr); buf.L[s0 + i] += v * (1 - pan) * 0.7; buf.R[s0 + i] += v * (1 + pan) * 0.7; }
}
function kick(buf, at, gain) { let ph = 0; const sr = buf.sr; put(buf, at, 0.32, (t) => { ph += (2 * Math.PI * (48 + 70 * Math.exp(-t * 30))) / sr; return Math.sin(ph) * Math.exp(-t * 10) * gain; }); }
function clank(buf, at, gain, pan = 0) { put(buf, at, 0.25, (t) => [1, 2.76, 5.4, 8.9].reduce((a, m, k) => a + Math.sin(2 * Math.PI * 520 * m * t) * Math.exp(-t * (18 + k * 10)) / (k + 1), 0) * gain, pan); }
function hat(buf, at, gain, rnd) { let y = 0; const a = 1 - Math.exp((-2 * Math.PI * 6000) / buf.sr); put(buf, at, 0.05, (t) => { const x = rnd() * 2 - 1; y += a * (x - y); return (x - y) * Math.exp(-t * 80) * gain; }, 0.3); }
function bass(buf, at, f, dur, gain) { put(buf, at, dur, (t) => Math.tanh(Math.sin(2 * Math.PI * f * t) * 1.6) * Math.exp(-t * 3) * Math.min(1, t / 0.01) * Math.min(1, (dur - t) / 0.05) * gain); }

export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 120, meter: [4, 4], offset: 0.5, sections: [{ name: '清晨', start: 0.5, end: 4 }, { name: '正午', start: 4, end: 8 }, { name: '钟面', start: 8, end: 11.5 }, { name: '傍晚', start: 11.5, end: duration }], hits: [{ name: '分格', at: 3.5 }, { name: '点灯', at: 12 }] };
  const { beats } = synth.grid({ ...grid, duration });
  const rnd = synth.rng(9), f = synth.freq;
  const line = ['D2', 'D2', 'F2', 'D2', 'G2', 'D2', 'F2', 'A2'];
  beats.forEach((at, i) => {
    if (at < 4) {
      // 清晨：嘀嗒，第三拍起加一点低音
      synth.knock(bgm, { at, gain: 0.06, seed: i, pan: i % 2 ? 0.3 : -0.3 });
      if (at > 1.9 && i % 2 === 0) bass(bgm, at, f('D2'), 0.9, 0.08);
    } else if (at < 8) {
      // 正午：机器全开
      kick(bgm, at, 0.28);
      hat(bgm, at + 0.25, 0.08, rnd);
      hat(bgm, at, 0.05, rnd);
      if (i % 2 === 1) clank(bgm, at, 0.07, 0.4);
      bass(bgm, at, f(line[i % 8]), 0.22, 0.12);
      bass(bgm, at + 0.25, f(line[(i + 3) % 8]), 0.2, 0.08);
    } else if (at < 11.5) {
      // 钟面：嘀嗒加密、低音变疏
      synth.knock(bgm, { at, gain: 0.08, seed: i, pan: -0.3 });
      synth.knock(bgm, { at: at + 0.25, gain: 0.05, seed: i + 50, pan: 0.3 });
      if (i % 2 === 0) bass(bgm, at, f(i % 4 ? 'A1' : 'D2'), 0.8, 0.1);
      if (i % 4 === 1) clank(bgm, at, 0.04, -0.2);
    } else if (at < duration - 1) {
      // 傍晚：低音长音，点灯的拍上一声拨弦
      if (i % 4 === 0) bass(bgm, at, f('D2'), 1.8, 0.07);
    }
  });
  [[12, 'A4'], [12.5, 'F4'], [13, 'D4'], [13.5, 'A3'], [14, 'D4']].forEach(([at, note]) => synth.qin(bgm, { at, note, dur: 2, gain: 0.1, bright: 0.6, vibrato: 0.1 }));
  synth.reverb(bgm, { mix: 0.18, size: 0.6 });
  synth.writeWav(bgm, out);
  return { grid };
}

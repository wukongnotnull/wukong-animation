// 配乐：鼓为主，100 BPM（一拍 0.6 秒）。四段跟着画面走：鼓手（鼓 + 镲）→ 鼓面（重拍 + 弱拍）→ 人群（加低音与高音动机）→ 滚奏、吊镲收住。
// 鼓用 synth.knock，镲与军鼓的沙声是用 synth.rng 现算的噪声，不用采样。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 100, meter: [4, 4], offset: 0, sections: [{ name: '鼓手', start: 0, end: 4.8 }, { name: '鼓面', start: 4.8, end: 8.4 }, { name: '人群', start: 8.4, end: 13.2 }, { name: '定格', start: 13.2, end: duration }], hits: [{ name: '收槌', at: 14.4 }] };
  const B = 0.6, at = (b) => b * B, r = synth.rng(85);
  const noise = (t, dur, gain, cut, pan = 0) => {
    const a = 1 - Math.exp((-2 * Math.PI * cut) / bgm.sr), s0 = Math.floor(t * bgm.sr), gl = Math.cos((pan + 1) * Math.PI * 0.25), gr = Math.sin((pan + 1) * Math.PI * 0.25);
    let y = 0;
    for (let i = 0; i < dur * bgm.sr && s0 + i < bgm.L.length; i++) {
      const x = r() * 2 - 1;
      y += a * (x - y);
      const v = (x - y) * Math.exp((-i / bgm.sr) * (5 / dur)) * gain * 1.4;
      bgm.L[s0 + i] += v * gl;
      bgm.R[s0 + i] += v * gr;
    }
  };
  // 鼓手：右手每拍一记鼓，左手半拍敲镲
  for (let b = 1; b <= 7; b++) { synth.knock(bgm, { at: at(b), gain: 0.5, seed: b }); if (b % 2 === 0) noise(at(b), 0.14, 0.12, 1800); }
  for (let b = 1.5; b <= 6.5; b++) noise(at(b), 0.06, 0.13, 6500, 0.3);
  for (let b = 3; b <= 7; b++) synth.qin(bgm, { at: at(b), note: b % 2 ? 'A2' : 'E2', dur: 0.5, gain: 0.16, bright: 0.45, vibrato: 0 });
  // 鼓面：右槌重、左槌轻
  for (let b = 9; b <= 13; b++) { synth.knock(bgm, { at: at(b), gain: 0.6, seed: b, pan: 0.25 }); synth.qin(bgm, { at: at(b), note: 'A2', dur: 0.5, gain: 0.16, bright: 0.45, vibrato: 0 }); }
  for (let b = 9.5; b <= 12.5; b++) synth.knock(bgm, { at: at(b), gain: 0.26, seed: b * 2, pan: -0.25 });
  // 人群：每拍一脚底鼓，半拍一声拍手，低音与五声音阶的短动机
  const riff = ['A4', 'C5', 'D5', 'E5', 'G5', 'E5'], bass = ['A2', 'A2', 'C3', 'C3', 'D3', 'E3'];
  for (let b = 15; b <= 20; b++) {
    synth.knock(bgm, { at: at(b), gain: 0.6, seed: b });
    noise(at(b + 0.5), 0.1, 0.17, 2200);
    synth.qin(bgm, { at: at(b), note: bass[b - 15], dur: 0.55, gain: 0.2, bright: 0.5, vibrato: 0 });
    synth.qin(bgm, { at: at(b), note: riff[b - 15], dur: 0.5, gain: 0.12, bright: 0.95, vibrato: 0 });
    synth.qin(bgm, { at: at(b + 0.5), note: riff[(b - 14) % 6], dur: 0.3, gain: 0.08, bright: 0.95, vibrato: 0 });
  }
  for (let k = 0; k < 4; k++) synth.knock(bgm, { at: at(21) + k * 0.15, gain: 0.2 + 0.1 * k, seed: 40 + k });
  // 定格：四下滚奏，吊镲和一个长和弦收住
  [23, 23.25, 23.5, 23.75].forEach((b, k) => synth.knock(bgm, { at: at(b), gain: 0.34 + 0.07 * k, seed: 50 + k, pan: k % 2 ? -0.25 : 0.25 }));
  synth.knock(bgm, { at: at(24), gain: 0.75, seed: 60 });
  noise(at(24), 1.8, 0.22, 3200);
  ['A2', 'E3', 'A3', 'C#4', 'E4', 'A4'].forEach((note, j) => synth.qin(bgm, { at: at(24) + j * 0.008, note, dur: 2.2, gain: 0.13, bright: 0.85, vibrato: 0.2 }));
  synth.writeWav(bgm, out);
  return { grid };
}

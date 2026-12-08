// 配乐：舒缓的长音铺底，D 大调，60 BPM。柔和的正弦长音和弦每小节换一次（慢起慢收，像风一阵阵过来），
// 山的轮廓浮现时（8.4 秒）加一层低八度；片名出现时（12.6 秒）几声明亮的拨弦，收在主和弦上。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration), sr = bgm.sr;
  const grid = { bpm: 60, meter: [4, 4], offset: 0, sections: [{ name: '生长', start: 0, end: 4 }, { name: '交织', start: 4, end: 7.5 }, { name: '山', start: 7.5, end: 11.5 }, { name: '片名', start: 11.5, end: duration }], hits: [{ name: '山现', at: 8.4 }, { name: '片名', at: 12.6 }] };
  synth.grid({ ...grid, duration });
  // 柔和长音：几个微失谐的正弦叠加，慢起慢收
  const pad = (at, len, note, gain, pan = 0) => {
    const f = synth.freq(note), a = Math.floor(at * sr), n = Math.floor(len * sr);
    const det = [0.997, 1, 1.004], ph = [0, 1.3, 2.1];
    for (let i = 0; i < n; i++) {
      const t = i / sr, env = Math.min(1, t / 1.6) * Math.min(1, (len - t) / 1.8), lfo = 1 + 0.12 * Math.sin(2 * Math.PI * 0.21 * t + f);
      let v = 0;
      for (let k = 0; k < 3; k++) v += Math.sin(2 * Math.PI * f * det[k] * t + ph[k]) + 0.18 * Math.sin(4 * Math.PI * f * det[k] * t);
      const j = a + i; if (j >= bgm.L.length) break;
      const s = v / 3 * env * lfo * gain;
      bgm.L[j] += s * (1 - pan) * 0.7; bgm.R[j] += s * (1 + pan) * 0.7;
    }
  };
  const chords = [['D3', 'A3', 'E4', 'F#4'], ['B2', 'F#3', 'D4', 'A4'], ['G2', 'D3', 'B3', 'F#4'], ['A2', 'E3', 'C#4', 'E4']];
  chords.forEach((ch, i) => ch.forEach((note, k) => pad(i * 3.8 + 0.1, 4.8, note, 0.05 - k * 0.006, -0.4 + k * 0.27)));
  pad(8.4, 5.5, 'G1', 0.06);
  pad(duration - 3.6, 3.6, 'D2', 0.05);
  ['D3', 'A3', 'F#4'].forEach((note, k) => pad(duration - 3.6, 3.6, note, 0.035, -0.3 + k * 0.3));
  ['A4', 'D5', 'E5', 'F#5', 'A5'].forEach((note, i) => synth.qin(bgm, { at: 12.6 + i * 0.32, note, dur: 2.4, gain: 0.07, bright: 0.85, vibrato: 0, pan: -0.4 + i * 0.2 }));
  synth.reverb(bgm, { mix: 0.4, size: 0.92 });
  synth.writeWav(bgm, out);
  return { grid };
}

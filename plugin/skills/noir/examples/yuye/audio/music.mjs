// 配乐：低沉的行走低音与长音，D 小调，66 BPM，长混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 66, meter: [4, 4], offset: 0.3, sections: [{ name: '路灯', start: 0.3, end: 4 }, { name: '剪影', start: 4, end: 7.5 }, { name: '百叶窗', start: 7.5, end: 11.5 }, { name: '离开', start: 11.5, end: duration }], hits: [] };
  const { beats, bars } = synth.grid({ ...grid, duration });
  const walk = ['D2', 'F2', 'A2', 'C3', 'A#2', 'A2', 'G2', 'E2', 'D2', 'F2', 'G#2', 'A2', 'C#3', 'A2', 'E2', 'D2'];
  beats.forEach((at, i) => { if (at < duration - 1) synth.qin(bgm, { at, note: walk[i % 16], dur: 0.9, gain: 0.15, bright: 0.25, vibrato: 0 }); });
  bars.forEach((at, i) => { if (at < duration - 2) synth.qin(bgm, { at: at + 0.45, note: ['F4', 'E4', 'D4', 'C#4'][i % 4], dur: 3.2, gain: 0.04, bright: 0.35, vibrato: 0.6 }); });
  synth.qin(bgm, { at: duration - 2.4, note: 'D3', dur: 2.4, gain: 0.12, bright: 0.3, vibrato: 0.4 });
  synth.reverb(bgm, { mix: 0.45, size: 0.92 });
  synth.writeWav(bgm, out);
  return { grid };
}

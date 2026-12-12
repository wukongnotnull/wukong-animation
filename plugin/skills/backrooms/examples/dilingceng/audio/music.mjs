// 配乐：几乎没有旋律——很低的长音与偶尔的不协和音，60 BPM，长混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 60, meter: [4, 4], offset: 0.2, sections: [{ name: '录像开始', start: 0.2, end: 4 }, { name: '拐角', start: 4, end: 8 }, { name: '灯闪', start: 8, end: 11.5 }, { name: '第零层', start: 11.5, end: duration }], hits: [{ name: '灯闪', at: 9.0 }] };
  synth.grid({ ...grid, duration });
  synth.qin(bgm, { at: 0.2, note: 'C#2', dur: 8, gain: 0.12, bright: 0.15, vibrato: 0.05 });
  synth.qin(bgm, { at: 4.2, note: 'G2', dur: 6, gain: 0.08, bright: 0.2, vibrato: 0.1 });
  synth.qin(bgm, { at: 6.1, note: 'D4', dur: 3, gain: 0.03, bright: 0.4, vibrato: 0.8 });
  synth.qin(bgm, { at: 6.15, note: 'D#4', dur: 3, gain: 0.025, bright: 0.4, vibrato: 0.8 });
  synth.qin(bgm, { at: 11.5, note: 'C#2', dur: duration - 11.5, gain: 0.12, bright: 0.15, vibrato: 0.05 });
  synth.qin(bgm, { at: 12.6, note: 'G#3', dur: 2.4, gain: 0.03, bright: 0.3, vibrato: 0.6 });
  synth.reverb(bgm, { mix: 0.5, size: 0.95 });
  synth.writeWav(bgm, out);
  return { grid };
}

// 配乐：柔和的音乐盒式拨弦，F 大调，84 BPM，中等混响。全部原创。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 84, meter: [3, 4], offset: 0.2, sections: [{ name: '布置', start: 0.2, end: 4 }, { name: '天黑', start: 4, end: 7.5 }, { name: '翻书', start: 7.5, end: 11.5 }, { name: '晚安', start: 11.5, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const mel = ['C6', 'A5', 'F5', 'G5', 'A5', 'C6', 'D6', 'C6', 'A5', 'G5', 'F5', 'E5', 'F5', 'A5', 'C6', 'F5', 'G5', 'A5', 'F5', 'C5', 'F5'];
  const roots = ['F3', 'D3', 'A#2', 'C3'];
  beats.forEach((at, i) => {
    if (at > duration - 1.2) return;
    synth.qin(bgm, { at, note: mel[i % mel.length], dur: 1.1, gain: 0.07, bright: 0.75, vibrato: 0 });
    if (i % 3 === 0) synth.qin(bgm, { at, note: roots[Math.floor(i / 3) % 4], dur: 2.1, gain: 0.1, bright: 0.3, vibrato: 0.1 });
  });
  synth.qin(bgm, { at: duration - 1.2, note: 'F5', dur: 1.2, gain: 0.07, bright: 0.7 });
  synth.reverb(bgm, { mix: 0.35, size: 0.7 });
  synth.writeWav(bgm, out);
  return { grid };
}

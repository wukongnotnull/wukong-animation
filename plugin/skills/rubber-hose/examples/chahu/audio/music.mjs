// 配乐：老动画式的跳跃旋律，F 大调，132 BPM，低音一拍一下、旋律切分。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const grid = { bpm: 132, meter: [4, 4], offset: 0, sections: [{ name: '走进来', start: 0, end: 3.5 }, { name: '踩拍子', start: 3.5, end: 7.5 }, { name: '口哨', start: 7.5, end: 11 }, { name: '跳舞', start: 11, end: duration }], hits: [] };
  const { beats } = synth.grid({ ...grid, duration });
  const tune = ['F5', 'A5', 'C6', 'A5', 'D6', 'C6', 'A5', 'G5', 'F5', 'G5', 'A5', 'F5', 'G5', 'E5', 'F5', 'C5'];
  beats.forEach((at, i) => {
    if (at > duration - 0.8) return;
    synth.qin(bgm, { at, note: i % 2 ? 'C3' : 'F2', dur: 0.3, gain: 0.16, bright: 0.6 });
    synth.qin(bgm, { at: at + 0.22, note: i % 2 ? 'A3' : 'C4', dur: 0.2, gain: 0.08, bright: 0.7 });
    const whistle = at > 8.5 && at < 10.7;
    synth.qin(bgm, { at, note: tune[i % tune.length], dur: whistle ? 0.4 : 0.25, gain: whistle ? 0.16 : 0.11, bright: 1, vibrato: whistle ? 0.4 : 0 });
  });
  synth.writeWav(bgm, out);
  return { grid };
}

// 配乐：体育转播式的拨弦律动，D 小调，128 BPM。比赛播放时是八分音符低音脉冲加反拍高音；
// 定格讲解（3.3–8.2 秒）抽掉脉冲，只留一个持续低音和每拍一声轻响，像屏住呼吸；8.2 秒恢复律动，进球时落到 D 大三和弦。
export default async function ({ synth, out, duration }) {
  const bgm = synth.buffer(duration);
  const FREEZE = 3.3, PLAY = 8.2, GOAL = 12.62;
  const grid = { bpm: 128, meter: [4, 4], offset: 0.2, sections: [{ name: '推进', start: 0, end: FREEZE }, { name: '定格讲解', start: FREEZE, end: PLAY }, { name: '按线播放', start: PLAY, end: GOAL }, { name: '进球', start: GOAL, end: duration }], hits: [{ name: '定格', at: FREEZE }, { name: '播放', at: PLAY }, { name: '进球', at: GOAL }] };
  const { beats } = synth.grid({ ...grid, duration });
  const roots = ['D2', 'D2', 'Bb1', 'Bb1', 'F2', 'F2', 'C2', 'C2'];
  const tops = ['A4', 'F4', 'D5', 'C5'];
  beats.forEach((at, i) => {
    const playing = at < FREEZE - 0.05 || (at >= PLAY && at < GOAL - 0.05);
    if (playing) {
      const root = roots[(i >> 1) % 8];
      synth.qin(bgm, { at, note: root, dur: 0.4, gain: 0.16, bright: 0.45, vibrato: 0 });
      synth.qin(bgm, { at: at + 0.234, note: root, dur: 0.28, gain: 0.09, bright: 0.5, vibrato: 0 });
      if (i % 2 === 1) synth.qin(bgm, { at: at + 0.117, note: tops[(i >> 1) % 4], dur: 0.35, gain: 0.06, bright: 0.85, vibrato: 0, pan: (i % 4 === 1 ? -0.3 : 0.3) });
    } else if (at >= FREEZE && at < PLAY) {
      synth.qin(bgm, { at, note: i % 2 ? 'A5' : 'D6', dur: 0.25, gain: 0.035, bright: 0.95, vibrato: 0, pan: 0.2 });
    }
  });
  // 定格：一个拉长的低音与五度，讲解期间悬着
  synth.qin(bgm, { at: FREEZE, note: 'D2', dur: 5, gain: 0.18, bright: 0.25, vibrato: 0.1 });
  synth.qin(bgm, { at: FREEZE + 0.05, note: 'A2', dur: 5, gain: 0.08, bright: 0.25, vibrato: 0.1 });
  // 恢复播放：上行三音带回律动
  ['A3', 'C4', 'D4'].forEach((note, i) => synth.qin(bgm, { at: PLAY - 0.35 + i * 0.117, note, dur: 0.4, gain: 0.1, bright: 0.8, vibrato: 0 }));
  // 进球：D 大三和弦扫弦，低音长音收住
  ['D3', 'F#3', 'A3', 'D4', 'F#4', 'A4', 'D5'].forEach((note, i) => synth.qin(bgm, { at: GOAL + 0.05 + i * 0.035, note, dur: 2.6, gain: 0.09, bright: 0.85, vibrato: 0, pan: -0.4 + i * 0.13 }));
  synth.qin(bgm, { at: GOAL + 0.05, note: 'D2', dur: 2.8, gain: 0.2, bright: 0.35, vibrato: 0 });
  synth.reverb(bgm, { mix: 0.2, size: 0.75 });
  synth.writeWav(bgm, out);
  return { grid };
}

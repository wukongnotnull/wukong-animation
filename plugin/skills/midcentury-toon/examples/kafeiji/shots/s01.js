// s01 —— 厨房、原子钟、方块头先生、片名、姿势跳变
wk.shot({
  render(ctx, t, s) {
    const M = wk.midcentury, k = (keys) => M.key(t, keys);
    wk.film.scene(ctx, s, wk.film.views(s).full, {
      pose: k([[0, 'idle'], [1.0, 'yawn'], [2.1, 'idle']]),
      mouth: k([[0, 'flat'], [1.0, 'yawn'], [2.1, 'flat']]),
      eyes: k([[0, 'sleepy'], [1.0, 'shut'], [2.1, 'sleepy'], [2.9, 'dot']]),
      tilt: k([[0, -0.04], [1.0, -0.12], [2.1, -0.04]]),
      title: M.hold(wk.seg(t, 0.4, 1.0), 10),
    });
  },
});

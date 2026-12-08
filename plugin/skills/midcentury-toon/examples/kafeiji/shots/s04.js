// s04 —— 放射星芒、端杯、姿势跳变、星芒点
wk.shot({
  render(ctx, t, s) {
    const M = wk.midcentury, k = (keys) => M.key(t, keys);
    wk.film.scene(ctx, s, wk.film.views(s).full, {
      radiant: true,
      pose: k([[0, 'hold'], [1.5, 'sip'], [2.3, 'hold']]),
      mouth: k([[0, 'smile'], [1.5, 'flat'], [2.3, 'smile']]),
      eyes: k([[0, 'shut'], [1.5, 'dot'], [2.3, 'shut']]),
      tilt: k([[0, -0.08], [1.5, -0.14], [2.3, -0.02]]),
      cup: 1,
      sparkle: t >= 2.5 ? M.hold(wk.seg(t, 2.5, 3.1), 5) + 0.01 : 0,
    });
  },
});

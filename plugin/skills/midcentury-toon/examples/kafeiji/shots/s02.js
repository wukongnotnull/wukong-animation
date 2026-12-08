// s02 —— 咖啡机（按下、抖动、蒸汽）、姿势跳变
wk.shot({
  render(ctx, t, s) {
    const M = wk.midcentury, k = (keys) => M.key(t, keys), p0 = s.cueIn('按钮'), p1 = s.cueOut('按钮');
    const shake = t >= p1 && t < 3.6 ? 1 : 0;
    wk.film.scene(ctx, s, wk.film.views(s).mid, {
      pose: k([[0, 'idle'], [0.4, 'reach'], [p0, 'press'], [p1 + 0.3, 'startle'], [2.4, 'wait']]),
      mouth: k([[0, 'flat'], [0.4, 'talk'], [p0, 'flat'], [p1 + 0.3, 'o'], [2.4, 'flat'], [3.2, 'smile']]),
      eyes: k([[0, 'dot'], [p1 + 0.3, 'wide'], [2.4, 'dot']]),
      tilt: k([[0, -0.04], [p1 + 0.3, 0.06], [2.4, -0.04]]),
      press: t >= p0 && t < p1 + 0.2,
      shake,
      gauge: M.hold(wk.seg(t, p1, 3.4), 6) * 0.85 + 0.1,
      steam: t >= 1.4 ? M.hold(wk.seg(t, 1.4, 2.4), 6) : 0,
    });
  },
});

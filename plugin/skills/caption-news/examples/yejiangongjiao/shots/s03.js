// s03 —— 站牌、大数字、压暗、字幕块
wk.shot({
  render(ctx, t, s) {
    const a = s.cueIn('数字'), b = s.cueOut('数字'), m = (a + b) / 2, out = wk.seg(t, 2.75, 3.1);
    const routes = wk.seg(t, a, a + 0.3) + wk.seg(t, m, m + 0.3) + wk.seg(t, b, b + 0.3);
    wk.film.scene(ctx, s, {
      bus: 1, routes, dim: 1, door: wk.seg(t, 3.0, 3.5),
      num: { step: Math.max(1, Math.round(routes)), k: wk.seg(t, a - 0.15, a + 0.75), out },
      cap: [['开到凌晨 *1 点*'], wk.seg(t, 1.25, 1.85), out, 'dark'],
    });
  },
});

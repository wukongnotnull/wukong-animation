// s03 —— 淡彩、点彩、缓拉
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.pot, V.full, wk.seg(t, 1.8, 3.5, 'sineInOut')), {
      guide: 1, frame: 1, far: 1, wires: 1, detail: 1, hatch: 1, lwall: 1, lshade: 1, awning: 1, ldoor: 1, rwall: 1, rwin: 1,
      pot: wk.seg(t, 0.1, 0.8), leaves: wk.seg(t, 0.4, 1.3), flowers: wk.seg(t, 0.8, 1.9),
    });
  },
});

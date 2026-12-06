// s03 —— 手、旋转箭头、数量标记
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.p3, V.full, wk.seg(t, 2.2, 3.5, 'sineInOut')), { frames: 1, p1: 1, p2: 1, p3: wk.seg(t, 0.1, 2.4) });
  },
});

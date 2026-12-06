// s02 —— 等值线、机械臂
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.peak, V.coast, wk.seg(t, 2.8, 4, 'sineInOut')), { frame: 1, title: 1, contours: 0.3 + 0.7 * wk.seg(t, 0, 3.9) });
  },
});

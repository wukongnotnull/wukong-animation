// s01 —— 纸、机械臂、单线字、等值线
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.full, V.peak, wk.seg(t, 3.0, 4, 'sineInOut')), { frame: wk.seg(t, 0.1, 1.0), title: wk.seg(t, 1.0, 2.0), contours: 0.3 * wk.seg(t, 2.0, 4.0) });
  },
});

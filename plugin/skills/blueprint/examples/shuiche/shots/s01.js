// s01 —— 蓝图纸、图框、中心线、粗实线
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.full, V.wheel, wk.seg(t, 3.0, 4, 'sineInOut')), { frame: wk.seg(t, 0.1, 1.6), center: wk.seg(t, 1.0, 1.8), rim: wk.seg(t, 1.6, 3.0) });
  },
});

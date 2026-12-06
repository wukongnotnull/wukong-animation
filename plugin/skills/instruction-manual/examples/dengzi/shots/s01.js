// s01 —— 白纸、步骤格、等距方块、圆柱、数量标记
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.full, V.p2, wk.seg(t, 3.0, 4, 'sineInOut')), { frames: wk.seg(t, 0.1, 1.4), p1: wk.seg(t, 1.0, 2.8) });
  },
});

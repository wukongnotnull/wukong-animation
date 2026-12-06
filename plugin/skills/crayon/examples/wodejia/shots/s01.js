// s01 —— 图画纸、描边、涂色、地面、太阳、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.full, V.house, wk.seg(t, 3.0, 4, 'sineInOut')), { ground: wk.seg(t, 0.2, 1.4), sun: wk.seg(t, 1.1, 2.9) });
  },
});

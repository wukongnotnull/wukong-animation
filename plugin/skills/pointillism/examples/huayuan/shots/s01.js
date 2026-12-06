// s01 —— 画布底、点彩（天空、太阳、远树）、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.full, V.flowers, wk.seg(t, 2.6, 4, 'sineInOut')), { sky: wk.seg(t, 0.1, 1.8), skyHi: wk.seg(t, 0.1, 1.4), cloud: wk.seg(t, 0.7, 1.9), sun: wk.seg(t, 0.9, 1.8), far: wk.seg(t, 1.5, 2.9), lawn: 0.35 * wk.seg(t, 2.0, 4.0) });
  },
});

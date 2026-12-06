// s01 —— 水彩纸、起稿、渐变平涂、晕染、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.full, V.tower, wk.seg(t, 2.9, 4, 'sineInOut')), { sketch: wk.seg(t, 0.1, 1.1), sky: wk.seg(t, 0.7, 2.0), sea: wk.seg(t, 1.6, 2.8), head: wk.seg(t, 2.2, 3.2) });
  },
});

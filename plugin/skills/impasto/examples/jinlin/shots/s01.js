// s01 —— 画布、铺底、笔触（天空、远山）、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.full, V.tree, wk.seg(t, 2.9, 4, 'sineInOut')), { under: wk.seg(t, 0.1, 0.9), sky: wk.seg(t, 0.7, 2.5), hills: wk.seg(t, 2.0, 3.0) });
  },
});

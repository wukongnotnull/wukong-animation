// s03 —— 小人、大树、描边、涂色、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.family, V.full, wk.seg(t, 2.0, 3.5, 'sineInOut')), { ground: 1, sun: 1, houseLine: 1, houseFill: 1, family: wk.seg(t, 0.0, 2.0), tree: wk.seg(t, 1.7, 3.4) });
  },
});

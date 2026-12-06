// s03 —— 风云、白粉笔、飞鸦、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.sky, V.full, wk.seg(t, 1.9, 3.5, 'sineInOut')), {
      ridge: 1, hill: 1, tree: 1, trunk: 1, clouds: wk.seg(t, 0.0, 1.4), light: 0.35 + 0.65 * wk.seg(t, 1.0, 2.4), crows: wk.seg(t, 0.6, 1.4),
    });
  },
});

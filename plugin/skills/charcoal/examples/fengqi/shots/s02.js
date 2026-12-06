// s02 —— 暗块、白粉笔、老树、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.trunk, V.sky, wk.seg(t, 2.4, 4, 'sineInOut')), {
      ridge: 1, hill: 1, tree: 1, trunk: wk.seg(t, 0.2, 1.4), light: wk.seg(t, 1.2, 2.2) * 0.35,
    });
  },
});

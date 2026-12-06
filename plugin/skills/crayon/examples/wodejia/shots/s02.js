// s02 —— 描边、涂色、房子、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.house, V.family, wk.seg(t, 2.8, 4, 'sineInOut')), { ground: 1, sun: 1, houseLine: wk.seg(t, 0.1, 1.5), houseFill: wk.seg(t, 1.3, 2.9) });
  },
});

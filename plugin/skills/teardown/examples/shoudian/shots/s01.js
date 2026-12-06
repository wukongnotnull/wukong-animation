// s01 —— 白底、回转体零件、标题
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.closed, V.full, wk.seg(t, 3.0, 4, 'sineInOut')), { draw: wk.seg(t, 0.2, 2.2), title: wk.seg(t, 1.6, 2.6) });
  },
});

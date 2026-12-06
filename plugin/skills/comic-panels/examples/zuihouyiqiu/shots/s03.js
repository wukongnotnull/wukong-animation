// s03 —— 叠化到第三格：起跳出手、速度线、拟声字
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s), F = wk.film;
    wk.comic.dissolve(ctx, s, wk.seg(t, 0, 0.9), (c) => F.scene(c, s, F.push(V.B, 1)), (c) => F.scene(c, s, F.push(V.C, wk.seg(t, 0, 3.5))));
  },
});

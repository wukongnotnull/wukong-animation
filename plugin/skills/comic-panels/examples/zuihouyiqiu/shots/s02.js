// s02 —— 叠化到第二格：慢慢上墨的眼神特写、集中线、气泡
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s), F = wk.film;
    wk.comic.dissolve(ctx, s, wk.seg(t, 0, 0.9), (c) => F.scene(c, s, V.A), (c) => F.scene(c, s, F.push(V.B, wk.seg(t, 0, 4))));
  },
});

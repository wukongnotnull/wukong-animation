// s04 —— 叠化回整页：第四格入网、爆点、拟声字、爆炸气泡
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s), F = wk.film;
    wk.comic.dissolve(ctx, s, wk.seg(t, 0, 0.9), (c) => F.scene(c, s, F.push(V.C, 1)), (c) => F.scene(c, s, V.full));
  },
});

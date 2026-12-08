// s03 —— 换版、弯刀（泥浪）
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s, s.p), V0 = wk.film.views(s, 1);
    wk.film.change(ctx, s, { v: V0.ox, st: wk.film.done({ mud: 0 }) }, wk.seg(t, 0, 1.1), V.hand, wk.film.done({ mud: wk.seg(t, 0.8, 2.6) }));
  },
});

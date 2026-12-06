// s02 —— 换版、形体（牛、犁、人）、沿线排刀、弯刀
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s, s.p);
    wk.film.change(ctx, s, { v: V.full, st: wk.film.done({ ox: 0, man: 0, mud: 0 }) }, wk.seg(t, 0, 1.2), V.ox, {
      sky: 1, mtn: 1, field: 1, ox: wk.seg(t, 0.9, 2.7), man: wk.seg(t, 2.1, 3.5),
    });
  },
});

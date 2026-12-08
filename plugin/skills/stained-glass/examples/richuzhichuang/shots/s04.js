// s04 —— 叠化（转场）、石墙与地面、墙上的光、地上光斑、光柱与浮尘、透光玻璃、铅条、石窗棂与石框、光晕、片名
wk.shot({
  render(ctx, t, s) {
    const k = wk.seg(t, 0, 0.8);
    if (k < 1) wk.film.closeup(ctx, s, s.gt);
    wk.stained.dissolve(ctx, s, k, (g) => wk.film.sunrise(g, s, s.gt));
  },
});

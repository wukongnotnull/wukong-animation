// s02 —— 叠化（转场）、石墙与地面、墙上的光、透光玻璃（逐块点亮）、铅条、石窗棂与石框、光晕
wk.shot({
  render(ctx, t, s) {
    const k = wk.seg(t, 0, 0.8);
    if (k < 1) wk.film.dark(ctx, s, s.gt);
    wk.stained.dissolve(ctx, s, k, (g) => wk.film.lighting(g, s, s.gt));
  },
});

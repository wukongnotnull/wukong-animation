// s03 —— 叠化（转场）、透光玻璃、斑驳与顺纹、气泡、铅条与焊点、光带、光晕
wk.shot({
  render(ctx, t, s) {
    const k = wk.seg(t, 0, 0.8);
    if (k < 1) wk.film.lighting(ctx, s, s.gt);
    wk.stained.dissolve(ctx, s, k, (g) => wk.film.closeup(g, s, s.gt));
  },
});

// s03 —— 流动、烤炉、形态变化
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.oven, V.full, wk.seg(t, 2.0, 3.5, 'sineInOut')), { belt: 1, stations: 1, title: 1 });
  },
});

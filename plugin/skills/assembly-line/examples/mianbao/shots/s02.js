// s02 —— 流动、工位动作、形态变化
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.press, V.oven, wk.seg(t, 2.6, 4, 'sineInOut')), { belt: 1, stations: 1, title: 1 });
  },
});

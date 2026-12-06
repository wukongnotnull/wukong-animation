// s04 —— 流动、计数牌
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, { belt: 1, stations: 1, title: 1, counter: wk.seg(t, 0.2, 0.8) });
  },
});

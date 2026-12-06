// s04 —— 编号徽章、说明卡
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, { tiles: 1, title: 1, trees: 1, roast: 1, route: 1, truck: 1, cafe: 1, badges: wk.seg(t, 0.1, 2.8) });
  },
});

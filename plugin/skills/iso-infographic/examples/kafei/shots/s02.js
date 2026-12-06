// s02 —— 圆锥树、建筑、烟、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.farm, V.road, wk.seg(t, 2.6, 4, 'sineInOut')), { tiles: 1, title: 1, trees: wk.seg(t, 0.1, 1.4), roast: wk.seg(t, 1.0, 2.2) });
  },
});

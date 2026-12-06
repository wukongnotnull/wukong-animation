// s02 —— 灯纸、转影、马、骑手、飞鸟、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    const view = wk.film.blend(V.close, V.mid, wk.seg(t, 2.6, 4, 'sineInOut'));
    wk.film.scene(ctx, s, view, [1, 0.12, 0.12]);
  },
});

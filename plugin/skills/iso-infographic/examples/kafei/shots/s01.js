// s01 —— 背景、地块、标题、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.full, V.farm, wk.seg(t, 2.9, 4, 'sineInOut')), { tiles: wk.seg(t, 0.2, 1.8), title: wk.seg(t, 1.2, 2.4) });
  },
});

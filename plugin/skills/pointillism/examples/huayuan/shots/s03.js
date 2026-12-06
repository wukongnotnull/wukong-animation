// s03 —— 点彩（树冠、树干、草地、小路）、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.tree, V.full, wk.seg(t, 1.2, 3.5, 'sineInOut')), { sky: 1, skyHi: 1, cloud: 1, sun: 1, far: 1, red: 1, yellow: 1, crown: wk.seg(t, 0.0, 1.3), crownLit: wk.seg(t, 0.6, 1.6), shade: wk.seg(t, 1.0, 2.2), trunk: wk.seg(t, 0.5, 1.1), lawn: 1, path: wk.seg(t, 0.5, 2.8) });
  },
});

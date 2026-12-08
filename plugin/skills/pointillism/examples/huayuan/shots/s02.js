// s02 —— 点彩（花坛）、色彩并置、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.flowers, V.tree, wk.seg(t, 2.2, 4, 'sineInOut')), { sky: 1, skyHi: 1, cloud: 1, sun: 1, far: 1, red: wk.seg(t, 0.1, 1.5), yellow: wk.seg(t, 0.9, 2.3), lawn: 0.35 + 0.65 * wk.seg(t, 0.0, 3.6) });
  },
});

// s03 —— 笔触（草地、小路、树）、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.path, V.full, wk.seg(t, 1.9, 3.5, 'sineInOut')), {
      under: 1, sky: 1, hills: 1, knife: 1, grass: wk.seg(t, 0.0, 1.6), path: wk.seg(t, 0.5, 2.0),
      trunk: [1, wk.seg(t, 1.8, 2.2), wk.seg(t, 2.0, 2.4)], crown: [1, wk.seg(t, 2.0, 3.3), wk.seg(t, 2.2, 3.4)],
    });
  },
});

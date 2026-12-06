// s02 —— 笔触（树干、树冠）、刮刀、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.tree, V.path, wk.seg(t, 2.1, 4, 'sineInOut')), { under: 1, sky: 1, hills: 1, trunk: [wk.seg(t, 0.1, 0.6)], crown: [wk.seg(t, 0.4, 1.9)], knife: wk.seg(t, 1.7, 2.3) });
  },
});

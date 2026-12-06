// s03 —— 灯帽、流苏、烛光、转影、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    const view = wk.film.blend(V.mid, V.full, wk.seg(t, 2.0, 3.5, 'sineInOut'));
    const far = 0.12 + 0.88 * wk.seg(t, 0.4, 1.8, 'sineInOut');
    wk.film.scene(ctx, s, view, [1, far, 0.12 + 0.88 * wk.seg(t, 0.8, 2.2, 'sineInOut')]);
  },
});

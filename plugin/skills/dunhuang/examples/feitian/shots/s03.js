// s03 —— 飞天、卷云、散花、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.mid, V.full, wk.seg(t, 2.0, 3.5, 'sineInOut')));
  },
});

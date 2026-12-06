// s02 —— 飞天、飘带、散花、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.near, V.mid, wk.seg(t, 1.9, 4, 'sineInOut')));
  },
});

// s02 —— 粉笔点、箭头、粉笔字、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.air, V.eye, wk.seg(t, 3.0, 4, 'sineInOut')), {
      title: 1, sun: 1, white: 1, air: wk.seg(t, 0.2, 1.1), scatter: wk.seg(t, 1.1, 2.4), red: wk.seg(t, 2.3, 3.0),
    });
  },
});

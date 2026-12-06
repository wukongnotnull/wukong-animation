// s01 —— 黑板、粉笔字、下划线、太阳、箭头
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.full, V.air, wk.seg(t, 3.2, 4, 'sineInOut')), {
      title: wk.seg(t, 0.2, 1.8), underline: wk.seg(t, 1.8, 2.2), sun: wk.seg(t, 2.1, 2.9), white: wk.seg(t, 2.7, 3.5),
    });
  },
});

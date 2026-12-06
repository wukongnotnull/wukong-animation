// s02 —— 动作虚线、粗箭头、圆柱
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.p2, V.p3, wk.seg(t, 2.8, 4, 'sineInOut')), { frames: 1, p1: 1, p2: wk.seg(t, 0.1, 2.6) });
  },
});

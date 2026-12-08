// s01 —— 米白底、外形线、外观明暗、标题
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.full, V.wall, wk.seg(t, 3.0, 4, 'sineInOut')), { draw: wk.seg(t, 0.2, 2.0), title: wk.seg(t, 1.6, 2.6) * (1 - wk.seg(t, 3.0, 3.5)) });
  },
});

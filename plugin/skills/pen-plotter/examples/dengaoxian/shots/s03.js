// s03 —— 换笔、路线、平行线填充、机械臂
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.coast, V.full, wk.seg(t, 2.0, 3.5, 'sineInOut')), { frame: 1, title: 1, contours: 1, route: wk.seg(t, 0.4, 1.6), sea: wk.seg(t, 1.6, 3.5), pen: t < 1.6 ? 'red' : 'ink' });
  },
});

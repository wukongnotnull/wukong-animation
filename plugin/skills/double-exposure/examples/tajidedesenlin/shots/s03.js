// s03 —— 叠印、闭着的眼、飞鸟、缓拉
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.eye, V.full, wk.seg(t, 1.8, 3.5, 'sineInOut')), { portrait: 1, forest: 1, eye: 1, bird: wk.seg(t, 0.3, 2.6) });
  },
});

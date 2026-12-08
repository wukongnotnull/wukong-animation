// s03 —— 叠印、闭着的眼、飞鸟、缓拉
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    const pullAt = s.orientation === 'portrait' ? 0.45 : 1.8;
    wk.film.scene(ctx, s, wk.film.blend(V.eye, V.full, wk.seg(t, pullAt, 3.5, 'sineInOut')), { portrait: 1, forest: 1, eye: 1, bird: wk.seg(t, 0.3, 2.6) });
  },
});

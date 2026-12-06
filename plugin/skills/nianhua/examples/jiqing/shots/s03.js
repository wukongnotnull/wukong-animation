// s03 —— 刷印、鲤鱼、祥云、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    const view = wk.film.blend(V.carp, V.full, wk.seg(t, 1.8, 3.5, 'sineInOut'));
    wk.film.scene(ctx, s, view, { ink: 1, red: 1, yellow: 1, peach: 1, green: 1, purple: wk.seg(t, 0.2, 1.4) });
  },
});

// s02 —— 刷印、套版、娃娃、缓推
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    const view = wk.film.blend(V.face, V.carp, wk.seg(t, 2.3, 4, 'sineInOut'));
    wk.film.scene(ctx, s, view, { ink: 1, red: 1, yellow: wk.seg(t, 0.2, 0.9), peach: wk.seg(t, 0.9, 1.5), green: wk.seg(t, 1.6, 2.3) });
  },
});

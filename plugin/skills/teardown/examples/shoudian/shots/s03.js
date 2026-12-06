// s03 —— 编号引线
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    const c = [1, 2, 3, 4].map((n, i) => wk.seg(t, 0.2 + i * 0.4, 0.9 + i * 0.4));
    wk.film.scene(ctx, s, wk.film.blend(V.head, V.full, wk.seg(t, 2.1, 3.5, 'sineInOut')), { draw: 1, title: wk.seg(t, 2.6, 3.4), axis: 1, explode: 1, callouts: c });
  },
});

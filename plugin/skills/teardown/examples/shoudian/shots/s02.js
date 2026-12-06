// s02 —— 爆炸、轴线
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.full, V.head, wk.seg(t, 2.9, 4, 'sineInOut')), { draw: 1, title: 1 - wk.seg(t, 2.9, 3.6), axis: wk.seg(t, 0.1, 0.6), explode: wk.seg(t, s.cueIn('拆开'), s.cueOut('拆开')) });
  },
});

// s02 —— 切开、剖面线
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.wall, V.mid, wk.seg(t, 2.8, 4, 'sineInOut')), { draw: 1, title: 1, cut: wk.seg(t, s.cueIn('切开'), s.cueOut('切开')), hatch: wk.seg(t, 1.4, 2.6) });
  },
});

// s03 —— 流动箭头、引线标注
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.mid, V.full, wk.seg(t, 2.0, 3.5, 'sineInOut')), { draw: 1, title: wk.seg(t, 2.8, 3.5), cut: 1, hatch: 1, flow: wk.seg(t, 0.1, 0.8), callouts: wk.seg(t, 0.6, 2.6) });
  },
});

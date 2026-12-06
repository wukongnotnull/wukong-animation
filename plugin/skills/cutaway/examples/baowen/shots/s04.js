// s04 —— 流动箭头、结论
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, { draw: 1, title: 1, cut: 1, hatch: 1, flow: 1, callouts: 1, text: wk.seg(t, 0.3, 2.0) });
  },
});

// s04 —— 标高、比例尺
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, { frame: 1, title: 1, contours: 1, route: 1, sea: 1, marks: wk.seg(t, 0.2, 2.6) });
  },
});

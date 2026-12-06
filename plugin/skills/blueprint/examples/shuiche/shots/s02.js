// s02 —— 细实线、粗实线、尺寸线
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.wheel, V.side, wk.seg(t, 2.8, 4, 'sineInOut')), { frame: 1, center: 1, rim: 1, spokes: wk.seg(t, 0.1, 1.2), buckets: wk.seg(t, 0.9, 2.1), dim: wk.seg(t, 1.9, 2.7) });
  },
});

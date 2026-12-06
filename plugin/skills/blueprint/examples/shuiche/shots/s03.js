// s03 —— 粗实线、剖面线、尺寸线、引线标注
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, wk.film.blend(V.side, V.full, wk.seg(t, 2.0, 3.5, 'sineInOut')), { frame: 1, center: 1, rim: 1, spokes: 1, buckets: 1, dim: 1, side: wk.seg(t, 0.1, 1.4), callouts: wk.seg(t, 1.2, 3.2) });
  },
});

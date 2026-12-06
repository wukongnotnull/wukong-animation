// s04 —— 转动、注释、盖章
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, { frame: 1, center: 1, rim: 1, spokes: 1, buckets: 1, dim: 1, side: 1, callouts: 1, rot: 0.18 * Math.pow(Math.max(0, t - 0.2), 1.5), notes: wk.seg(t, 0.4, 1.8), stamp: wk.seg(t, s.cueIn('盖章'), s.cueOut('盖章')) });
  },
});

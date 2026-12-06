// s04 —— 风云、飞鸦、题字
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, { ridge: 1, hill: 1, tree: 1, trunk: 1, clouds: 1, light: 1, crows: 1 });
    wk.charcoal.title(ctx, s, '风起', { x: 0.17 * s.W, y: 0.34 * s.H, size: 150 * s.u, progress: wk.seg(t, s.cueIn('题字'), s.cueOut('题字')) });
  },
});

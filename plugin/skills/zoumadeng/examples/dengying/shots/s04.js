// s04 —— 夜色、转影、题字
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, [1, 1, 1]);
    wk.zoumadeng.title(ctx, '灯影流年', { x: 0.33 * s.W, y: 0.58 * s.H, size: 80 * s.u, progress: wk.seg(t, 0.4, 2.2) });
  },
});

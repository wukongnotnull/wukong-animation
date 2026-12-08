// s04 —— 刮刀（夕阳）、签名
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, { under: 1, sky: 1, hills: 1, knife: 1, grass: 1, path: 1, trunk: [1, 1, 1], crown: [1, 1, 1], sun: wk.seg(t, 0.2, 1.2) });
    wk.impasto.signature(ctx, '金色树林', { x: 0.96 * s.W, y: 0.94 * s.H, size: 72 * s.u, color: wk.impasto.palette.sun, progress: wk.seg(t, s.cueIn('签名'), s.cueOut('签名')) });
  },
});

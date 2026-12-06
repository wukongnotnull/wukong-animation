// s04 —— 排线（墙面）、落款
wk.shot({
  render(ctx, t, s) {
    const V = wk.film.views(s);
    wk.film.scene(ctx, s, V.full, {
      guide: 1, contour: 1, erase: 1, wall: wk.seg(t, 0.0, 1.0),
      shade: { teapot: 1, cup: 1, apple: 1 }, shadow: { teapot: 1, cup: 1, apple: 1 },
    });
    wk.pencil.signature(ctx, s, '午后 · 写生', { x: 0.92 * s.W, y: 0.88 * s.H, size: 54 * s.u, align: 'right', progress: wk.seg(t, s.cueIn('落款'), s.cueOut('落款')) });
  },
});

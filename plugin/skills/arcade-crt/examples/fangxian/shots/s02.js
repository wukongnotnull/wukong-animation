// s02 —— 编队、战机、子弹、街机后期
wk.shot({
  render(ctx, t, s) {
    const A = wk.arcade, X = wk.px, P = A.palette;
    const buf = X.buffer(A.W, A.H, P.black), g = buf.ctx;
    A.stars(g, s.gt);
    A.formation(g, { t: s.gt });
    const sx = 160 + Math.sin(t * 1.3) * 70;
    for (let k = 0; k < 8; k++) { const t0 = 0.4 + k * 0.5; A.bullet(g, 160 + Math.sin(t0 * 1.3) * 70, 150, 20, wk.seg(t, t0, t0 + 0.7)); }
    A.ship(g, sx, 152);
    A.hud(g, 1200, 50000, s.gt);
    A.lives(g, 2);
    X.present(ctx, s, buf);
    A.finish(ctx, s);
  },
});

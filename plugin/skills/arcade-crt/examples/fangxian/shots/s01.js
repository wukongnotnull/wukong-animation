// s01 —— 星空、点阵字、闪烁、街机后期
wk.shot({
  render(ctx, t, s) {
    const A = wk.arcade, X = wk.px, P = A.palette;
    const buf = X.buffer(A.W, A.H, P.black), g = buf.ctx;
    A.stars(g, s.gt);
    A.hud(g, 0, 50000, s.gt);
    X.text(g, 'STAR', 160, 50, { color: P.cyan, scale: 3, align: 'center', shadow: P.blue, count: Math.ceil(4 * wk.seg(t, 0.2, 0.8)) });
    X.text(g, 'DEFENDER', 160, 78, { color: P.magenta, scale: 3, align: 'center', shadow: P.red, count: Math.ceil(8 * wk.seg(t, 0.6, 1.4)) });
    X.cjk(g, '星际防线', 160, 106, { size: 12, color: P.yellow, align: 'center', count: Math.ceil(4 * wk.seg(t, 1.3, 1.8)) });
    if (t > 1.8 && Math.floor(s.gt * 2.5) % 2 === 0) X.text(g, 'INSERT COIN', 160, 140, { color: P.white, align: 'center' });
    X.text(g, 'CREDIT 0', 300, 168, { color: P.white, align: 'right' });
    X.present(ctx, s, buf);
    A.finish(ctx, s);
  },
});

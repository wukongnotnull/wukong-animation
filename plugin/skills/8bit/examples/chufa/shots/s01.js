// s01 —— 标题画面、点阵字、闪烁
wk.shot({
  render(ctx, t, s) {
    const B = wk.eightbit, X = wk.px, P = B.palette;
    const buf = X.buffer(B.W, B.H, P.black), g = buf.ctx;
    B.backdrop(g, s.gt * 10);
    B.ground(g, s.gt * 10);
    X.box(g, 48, 26, 160, 54, { bg: P.brick, border: P.black, inner: P.gold });
    X.text(g, 'HERO QUEST', 128, 38, { color: P.white, scale: 2, align: 'center', shadow: P.brickDark, count: Math.ceil(10 * wk.seg(t, 0.2, 1.2)) });
    X.cjk(g, '勇者出发', 128, 60, { size: 13, color: P.white, align: 'center', shadow: P.brickDark, count: Math.ceil(4 * wk.seg(t, 1.0, 1.6)) });
    if (t > 1.6 && Math.floor(s.gt * 2.5) % 2 === 0) X.text(g, 'PRESS START', 128, 92, { color: P.white, align: 'center', shadow: P.black });
    X.text(g, '© 1987 WUKONG', 128, 132, { color: P.white, align: 'center' });
    B.hero(g, 40, 96, 'run1', false);
    X.present(ctx, s, buf, { bg: P.black });
  },
});

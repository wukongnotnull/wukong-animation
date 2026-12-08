// s01 —— 标题画面、点阵字、闪烁
wk.shot({
  render(ctx, t, s) {
    const B = wk.eightbit, X = wk.px, P = B.palette;
    const buf = wk.film.world(s, { title: true }), g = buf.ctx;
    // 收尾：标题框分几档合上，接到下一镜的关卡画面
    const close = Math.floor(wk.seg(t, 2.8, 3.3) * 6) / 6, h = Math.round(50 * (1 - close));
    if (h >= 6) X.box(g, 30, 14 + (50 - h) / 2, 180, h, { bg: P.navy, border: P.black, inner: P.stoneLight });
    if (close === 0) {
      X.text(g, 'LITTLE KNIGHT', 120, 23, { color: P.white, scale: 2, align: 'center', shadow: P.black, count: Math.ceil(13 * wk.seg(t, 0.2, 1.2)) });
      X.cjk(g, '勇者出发', 120, 42, { size: 13, color: P.gold, align: 'center', shadow: P.black, count: Math.ceil(4 * wk.seg(t, 1.0, 1.6)) });
      if (t > 1.6 && Math.floor(s.gt * 2.5) % 2 === 0) X.text(g, 'PRESS START', 120, 76, { color: P.white, align: 'center', shadow: P.navy });
    }
    if (close < 1) X.text(g, '© 1987 WUKONG', 120, 123, { color: P.white, align: 'center', shadow: P.wood });
    X.present(ctx, s, buf, { bg: P.black });
  },
});

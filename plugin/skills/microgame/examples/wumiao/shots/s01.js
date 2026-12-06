// s01 —— 条纹底、大号指令、生命、圆形转场
wk.shot({
  render(ctx, t, s) {
    const M = wk.micro, X = wk.px, P = M.palette;
    const buf = X.buffer(M.W, M.H, P.purple), g = buf.ctx;
    M.stripes(g, P.purple, '#7A48EE', s.gt);
    M.hearts(g, 4);
    M.score(g, 0);
    X.text(g, 'STAGE 1', M.W / 2, 92, { color: P.yellow, scale: 2, align: 'center', shadow: P.ink, count: Math.ceil(7 * wk.seg(t, 0.8, 1.4)) });
    M.command(g, '准备！', wk.seg(t, 0.2, 0.7), { y: 52, size: 30 });
    M.wipe(g, 0.85 * wk.seg(t, 2.0, 3.0, 'sineIn'), (c) => M.stripes(c, P.yellow, '#FFC61A', s.gt));
    X.present(ctx, s, buf, { bg: P.ink });
  },
});

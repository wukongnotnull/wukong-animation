// s04 —— 过关、加速、圆形转场
wk.shot({
  render(ctx, t, s) {
    const M = wk.micro, X = wk.px, P = M.palette;
    const buf = X.buffer(M.W, M.H, P.pink), g = buf.ctx;
    M.stripes(g, P.pink, '#F44A79', s.gt * 2);
    M.hearts(g, 4);
    M.score(g, 2);
    M.command(g, '过关！', wk.seg(t, 0.5, 0.9), { y: 48, size: 32, color: P.yellow });
    if (t > 1.4 && Math.floor(s.gt * 4) % 2 === 0) X.text(g, 'SPEED UP!', M.W / 2, 88, { color: P.white, scale: 2, align: 'center', shadow: P.ink });
    M.ring(g, 0.85 + 0.15 * wk.seg(t, 0, 0.3), (c) => M.stripes(c, P.cyan, '#2FB998', s.gt));
    X.present(ctx, s, buf, { bg: P.ink });
  },
});

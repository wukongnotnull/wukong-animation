// s02 —— 小游戏：接住！导火索、苹果、篮子、圆形转场
wk.shot({
  render(ctx, t, s) {
    const M = wk.micro, X = wk.px, P = M.palette;
    const buf = X.buffer(M.W, M.H, P.yellow), g = buf.ctx;
    M.stripes(g, P.yellow, '#FFC61A', s.gt);
    X.rect(g, 0, 112, M.W, 23, P.green);
    const catchT = s.cueIn('接住');
    const ax = 150, ay = Math.min(102, wk.lerp(-10, 102, wk.seg(t, 0.8, catchT, 'quadIn')));
    const bx = wk.lerp(70, ax, wk.ease.cubicInOut(wk.seg(t, 1.0, catchT - 0.2)));
    if (t < catchT + 0.05) M.apple(g, ax, ay);
    M.basket(g, bx, 104);
    if (t >= catchT) { M.apple(g, bx, 101); X.text(g, 'OK!', bx, 84 - Math.round((t - catchT) * 8), { color: P.white, align: 'center', shadow: P.ink }); }
    M.hearts(g, 4);
    M.score(g, t > catchT ? 1 : 0);
    M.command(g, '接住！', wk.seg(t, 0.4, 0.8) * (1 - wk.seg(t, 1.6, 1.8)), { y: 42 });
    M.fuse(g, wk.seg(t, 0.6, 4.2), s.gt);
    M.ring(g, 0.85 + 0.15 * wk.seg(t, 0, 0.3), (c) => M.stripes(c, P.purple, '#7A48EE', s.gt));
    M.wipe(g, 0.85 * wk.seg(t, 3.5, 4.5, 'sineIn'), (c) => M.stripes(c, P.cyan, '#2FB998', s.gt));
    X.present(ctx, s, buf, { bg: P.ink });
  },
});

// s03 —— 小游戏：按下！大按钮、手指、推近、圆形转场
wk.shot({
  render(ctx, t, s) {
    const M = wk.micro, X = wk.px, P = M.palette;
    const buf = X.buffer(M.W, M.H, P.cyan), g = buf.ctx;
    M.stripes(g, P.cyan, '#2FB998', s.gt);
    const hit = s.cueIn('按下');
    const fy = wk.lerp(-10, 58, wk.seg(t, 1.0, hit, 'quadIn')) - 10 * wk.seg(t, hit + 0.3, hit + 0.8);
    const pressed = wk.seg(t, hit - 0.05, hit + 0.05) * (1 - wk.seg(t, hit + 0.3, hit + 0.6));
    M.button(g, 120, 80, pressed);
    M.finger(g, 120, fy);
    if (t > hit) X.text(g, 'BOOM!', 120, 30 - Math.round((t - hit) * 4), { color: P.yellow, scale: 2, align: 'center', shadow: P.ink });
    M.hearts(g, 4);
    M.score(g, t > hit ? 2 : 1);
    M.command(g, '按下！', wk.seg(t, 0.4, 0.8) * (1 - wk.seg(t, 1.5, 1.7)), { y: 42 });
    M.fuse(g, wk.seg(t, 0.6, 3.6), s.gt);
    M.ring(g, 0.85 + 0.15 * wk.seg(t, 0, 0.3), (c) => M.stripes(c, P.yellow, '#FFC61A', s.gt));
    M.wipe(g, 0.85 * wk.seg(t, 3.0, 4.0, 'sineIn'), (c) => M.stripes(c, P.pink, '#F44A79', s.gt * 2));
    const z = 1 + 0.5 * wk.ease.sineInOut(wk.seg(t, 0.5, 1.8)) * (1 - wk.ease.sineInOut(wk.seg(t, 2.6, 3.4)));
    X.present(ctx, s, buf, { bg: P.ink, view: { cx: 120, cy: wk.lerp(67, 72, (z - 1) / 0.5), zoom: z } });
  },
});

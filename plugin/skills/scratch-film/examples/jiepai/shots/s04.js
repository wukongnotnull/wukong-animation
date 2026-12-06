// s04 —— 星芒、刻痕圆、刻字、直刻后期
wk.shot({
  render(ctx, t, s) {
    const K = wk.scratch, P = K.palette, p = K.pulse(s.gt, 120, 3.5, 4);
    K.leader(ctx, s);
    K.sprockets(ctx, s, s.gt * 220 * s.u * (1 - wk.seg(t, 2.4, 3.5)));
    const k = wk.ease.cubicOut(wk.seg(t, 0, 1.2));
    K.burst(ctx, s, s.W / 2, s.H / 2, (60 + 40 * p) * s.u, (120 + 260 * k + 60 * p) * s.u, 16, { colors: [P.scratch, P.yellow, P.red, P.blue], rot: s.gt * 0.3, seed: 20 });
    K.line(ctx, s, K.circlePts(s.W / 2, s.H / 2, (50 + 20 * p) * s.u), { closed: true, width: 5, seed: 30 });
    if (t > 1.6) K.text(ctx, s, '完', { x: s.W / 2, y: 0.86 * s.H, size: 80 * s.u, seed: 40 });
    K.finish(ctx, s);
  },
});

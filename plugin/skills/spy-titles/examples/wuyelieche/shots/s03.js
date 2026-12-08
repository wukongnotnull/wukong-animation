// s03 —— 光圈、旋梯、奔跑的人影、字幕条、条带幕
wk.shot({
  render(ctx, t, s) {
    const S = wk.spy, P = S.palette, u = s.u, W = s.W, H = s.H;
    S.bg(ctx, s, P.black);
    const st = { x: 0.57 * W, y: 0.5 * H, r: 0.64 * H * (1 + 0.1 * wk.seg(t, 0, 4, 'sineInOut')), rot: -0.2 * t, from: -0.6, well: P.red };
    S.stairwell(ctx, st);
    // 黑影在前、红影在后，沿旋梯一圈圈追下去
    const p = 0.05 + 0.33 * t;
    S.runner(ctx, { ...S.onStairs(st, p - 0.24), phase: t * 13 + 1.7, color: P.red });
    S.runner(ctx, { ...S.onStairs(st, p), phase: t * 13, color: P.black });
    S.credit(ctx, s, { x: 0, y: 0.13 * H, w: 0.47 * W, h: 104 * u, k: wk.seg(t, 1.0, 1.6), out: wk.seg(t, 2.9, 3.4), color: P.red, ink: P.cream, label: '摄影', text: '月台上的影子' });
    // 光圈从天井的一点红打开
    const ki = wk.seg(t, 0.1, 1.5);
    if (ki < 1) S.iris(ctx, s, { x: st.x, y: st.y, r: Math.max(30 * u, 0.64 * W * Math.pow(ki, 0.8)) });
    S.blinds(ctx, s, { mode: 'cover', k: wk.seg(t, 2.9, 3.9), angle: Math.PI / 2, n: 7, color: P.black, seed: 37, overlap: 0.35 });
    // 黑幕合上时，一道红线先划过（下一镜的色条沿着它来）
    S.rule(ctx, 0.5 * W - 0.7 * W * Math.cos(0.06), 0.5 * H + 0.7 * W * Math.sin(0.06), 0.5 * W + 0.7 * W * Math.cos(0.06), 0.5 * H - 0.7 * W * Math.sin(0.06), 10 * u, P.red, 0, wk.seg(t, 3.3, 3.9, 'cubicOut'));
    S.finish(ctx, s);
  },
});

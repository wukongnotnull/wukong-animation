// s01 —— 条带幕、分割线、铁轨、圆片、字幕条
wk.shot({
  render(ctx, t, s) {
    const S = wk.spy, P = S.palette, u = s.u, W = s.W, H = s.H, vx = 0.5 * W, vy = 0.44 * H, A = -0.42;
    S.bg(ctx, s, P.black);
    S.disc(ctx, 0.81 * W, 0.19 * H, 80 * u, P.cream, 4); // 月亮
    S.rails(ctx, s, { vx, vy, t: s.gt, speed: 1.5 });
    S.disc(ctx, vx, vy - 12 * u, (6 + 18 * wk.seg(t, 0.8, 4, 'quadIn')) * u, P.red, 2); // 远处驶来的车灯
    S.blinds(ctx, s, { mode: 'open', k: wk.seg(t, 0.45, 2.1), angle: A, n: 7, seed: 12 });
    // 先有两道线划过黑幕，条带再沿着线退开
    const D = Math.hypot(W, H) * 0.6, cx = Math.cos(A) * D, cy = Math.sin(A) * D;
    S.rule(ctx, 0.5 * W - cx, 0.42 * H - cy, 0.5 * W + cx, 0.42 * H + cy, 7 * u, P.cream, wk.seg(t, 1.0, 1.7, 'cubicInOut'), wk.seg(t, 0.1, 0.7, 'cubicOut'));
    S.rule(ctx, 0.5 * W + cx, 0.66 * H + cy, 0.5 * W - cx, 0.66 * H - cy, 16 * u, P.red, wk.seg(t, 1.3, 2.0, 'cubicInOut'), wk.seg(t, 0.3, 0.9, 'cubicOut'));
    S.strip(ctx, { x: 0.3 * W, y: 0.2 * H, angle: A, len: 1.5 * W, w: 54 * u, color: P.cream, a: wk.seg(t, 2.3, 3.2, 'cubicInOut'), b: wk.seg(t, 1.9, 2.8, 'cubicInOut'), seed: 15 });
    S.credit(ctx, s, { x: 0.06 * W, y: 0.85 * H, w: 0.6 * W, h: 108 * u, k: wk.seg(t, 1.7, 2.3), out: wk.seg(t, 2.95, 3.45), color: P.red, ink: P.cream, label: '子夜影业', text: '一部并不存在的影片' });
    S.blinds(ctx, s, { mode: 'cover', k: wk.seg(t, 2.9, 3.9), angle: -A, n: 6, color: P.red, seed: 23, overlap: 0.35 });
    // 红幕合上时，下一镜的两道黑线先划进来
    S.rule(ctx, 0, 0.055 * H, W, 0.055 * H, 5 * u, P.black, 0, wk.seg(t, 3.3, 3.9, 'cubicOut'));
    S.rule(ctx, W, 0.085 * H, 0, 0.085 * H, 3 * u, P.black, 0, wk.seg(t, 3.45, 3.95, 'cubicOut'));
    S.finish(ctx, s);
  },
});

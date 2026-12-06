// s02 —— 釉白、瓷板、勾线、分水
wk.shot({
  render(ctx, t, s) {
    const Q = wk.qinghua, u = s.u;
    Q.ground(ctx, s);
    ctx.save();
    ctx.globalAlpha = wk.seg(t, 0, 0.5, 'sineInOut') * (1 - wk.seg(t, 3.5, 4, 'sineInOut'));
    Q.tile(ctx, s, { x: 0.18 * s.W, y: 0.1 * s.H, w: 0.64 * s.W, h: 0.8 * s.H });
    Q.leaf(ctx, { x: 0.47 * s.W, y: 0.62 * s.H, len: 300 * u, angle: 2.75, progress: wk.seg(t, 2.0, 3.3), u: 2 * u });
    Q.leaf(ctx, { x: 0.53 * s.W, y: 0.62 * s.H, len: 300 * u, angle: 0.4, progress: wk.seg(t, 2.2, 3.4), u: 2 * u });
    Q.lotus(ctx, { x: 0.5 * s.W, y: 0.52 * s.H, R: 380 * u, progress: wk.seg(t, 0.4, 2.8), u: 2 * u });
    ctx.restore();
  },
});

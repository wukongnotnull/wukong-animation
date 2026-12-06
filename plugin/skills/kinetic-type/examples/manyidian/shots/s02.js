// s02 —— 字距拉开、整体放大
wk.shot({
  render(ctx, t, s) {
    const K = wk.kinetic, size = 180 * s.u;
    K.bg(ctx, s);
    K.line(ctx, '慢一点', { x: s.W / 2, y: 0.2 * s.H, size, scale: 0.6, fx: K.fx('none', 1, { size, accentAt: [0] }) });
    const k = wk.seg(t, 0.2, 3.8, 'sineInOut');
    K.line(ctx, '再慢一点', { x: s.W / 2, y: s.H / 2 + 40 * s.u, size, tracking: 0.05 + 0.5 * k, scale: 0.9 + 0.35 * k, fx: K.fx('flip', wk.seg(t, 0.1, 1.0), { size, color: '#F5F3EE', accentAt: [1] }) });
    K.beat(ctx, s, K.pulse(s.gt, 84, 0.3));
  },
});

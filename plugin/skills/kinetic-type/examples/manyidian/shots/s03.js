// s03 —— 翻转、四散聚拢
wk.shot({
  render(ctx, t, s) {
    const K = wk.kinetic, size = 200 * s.u;
    K.bg(ctx, s);
    const fade = 1 - wk.seg(t, 0, 0.6);
    if (fade > 0) { ctx.save(); ctx.globalAlpha = fade; K.line(ctx, '再慢一点', { x: s.W / 2, y: s.H / 2 + 40 * s.u, size: 180 * s.u, tracking: 0.55, scale: 1.25 }); ctx.restore(); }
    K.line(ctx, '才能', { x: s.W / 2, y: s.H / 2, size, fx: K.fx('scatter', wk.seg(t, 0.3, 1.8), { size, accentAt: [1] }) });
    K.beat(ctx, s, K.pulse(s.gt, 84, 0.3));
  },
});

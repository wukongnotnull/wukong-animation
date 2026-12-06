// s01 —— 逐字落下回弹、节拍条
wk.shot({
  render(ctx, t, s) {
    const K = wk.kinetic, size = 220 * s.u;
    K.bg(ctx, s);
    const out = wk.seg(t, 2.8, 3.5, 'sineIn');
    K.line(ctx, '慢一点', { x: s.W / 2, y: s.H / 2 - out * 0.3 * s.H, size, scale: 1 - 0.4 * out, fx: K.fx('drop', wk.seg(t, 0.3, 1.8), { size, accentAt: [0] }) });
    K.beat(ctx, s, K.pulse(s.gt, 84, 0.3));
  },
});

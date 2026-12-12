// s04 —— 升起、文字：镜头升高看到山谷全貌，片名浮现
wk.shot({ render(ctx, t, s) {
  wk.film.draw(ctx, s);
  const L = wk.lp, a = wk.seg(t, 1.3, 2.2), y = (s.orientation === 'portrait' ? 0.2 : 0.2) * s.H;
  L.text(ctx, '山谷', { x: s.W / 2, y, size: 120 * s.u, weight: '900', alpha: a, tracking: 0.3 });
  L.text(ctx, 'LOW POLY  ·  低多边形', { x: s.W / 2, y: y + 96 * s.u, size: 30 * s.u, family: 'Inter', weight: '700', tracking: 0.25, alpha: wk.seg(t, 1.8, 2.5) * 0.9 });
} });

// s04 —— 缝出来的字：云飘走，太阳回来，片名缝在天上
wk.shot({ render(ctx, t, s) {
  wk.film.draw(ctx, s, wk.film.cam(s.gt));
  const y = (s.orientation === 'portrait' ? 0.16 : 0.17) * s.H;
  wk.felt.text(ctx, '一朵云', { x: (s.orientation === 'portrait' ? 0.5 : 0.36) * s.W, y, size: 120 * s.u, alpha: wk.seg(t, 1.6, 2.3) });
  wk.felt.text(ctx, 'FELT CRAFT · 毛毡', { x: (s.orientation === 'portrait' ? 0.5 : 0.36) * s.W, y: y + 104 * s.u, size: 30 * s.u, alpha: wk.seg(t, 2.0, 2.6), family: 'Inter', weight: '800', tracking: 0.18 });
} });

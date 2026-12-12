// s04 —— 天色、文字：天色变暗，窗户一格格亮起，片名
wk.shot({ render(ctx, t, s) {
  wk.film.draw(ctx, s, wk.film.cam(s.gt));
  const TS = wk.tilt, y = 0.14 * s.H;
  TS.text(ctx, '小城一天', { x: s.W / 2, y, size: 96 * s.u, alpha: wk.seg(t, 1.6, 2.3) });
  TS.text(ctx, 'TILT-SHIFT MINIATURE · 移轴微缩', { x: s.W / 2, y: y + 80 * s.u, size: 26 * s.u, family: 'Inter', weight: '700', tracking: 0.3, alpha: wk.seg(t, 2.0, 2.6) * 0.9 });
} });

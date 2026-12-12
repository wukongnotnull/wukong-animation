// s04 —— 片名：拉回全景，整条路线与总里程；片名
wk.shot({ render(ctx, t, s) {
  const { km } = wk.film.draw(ctx, s), p = s.orientation === 'portrait';
  wk.mr.odometer(ctx, s, km, '全程', { x: 60 * s.u, y: s.H - 200 * s.u });
  wk.mr.title(ctx, s, '三城之旅', 'MAP ROUTE · 地图路线', { x: (p ? 0.08 : 0.06) * s.W, y: (p ? 0.14 : 0.16) * s.H, alpha: wk.seg(t, 1.2, 1.9) });
} });

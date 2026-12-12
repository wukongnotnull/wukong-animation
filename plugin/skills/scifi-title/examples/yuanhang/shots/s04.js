// s04 —— 金属片名：金属片名浮现，一道光扫过
wk.shot({ render(ctx, t, s) {
  wk.film.draw(ctx, s, wk.film.cam(s.gt));
  const y = (s.orientation === 'portrait' ? 0.3 : 0.29) * s.H;
  wk.sf.title(ctx, s, 'VOYAGE', '远 航 · 科 幻 片 头', { x: s.W / 2, y, alpha: wk.seg(t, 0.6, 1.8), sweep: wk.seg(t, 1.6, 3.0), size: s.orientation === 'portrait' ? 110 : 150 });
  wk.sf.grade(ctx, s);
} });

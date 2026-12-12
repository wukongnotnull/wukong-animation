// s02 —— 产品、光扫过：聚光里，耳机盒转出来，一道光扫过机身
wk.shot({ render(ctx, t, s) {
  const F = wk.film; F.draw(ctx, s, F.cam(s.gt));
  wk.pl.sweep(ctx, s, wk.seg(t, 2.0, 3.2), { x: s.W * 0.3, y: s.H * 0.4, w: s.W * 0.4, h: s.H * 0.35, alpha: 0.18 });
  wk.pl.disclaimer(ctx, s);
} });

// s04 —— 霓虹片名：镜头升起看整条街，片名亮起
wk.shot({ render(ctx, t, s) {
  wk.film.draw(ctx, s, wk.film.cam(s.gt));
  const k = wk.seg(t, 1.4, 1.6), on = k > 0 && k < 1 ? (Math.floor(t * 30) % 2 ? 0.3 : 1) : k;
  wk.hk.title(ctx, s, '霓虹街', '90s HONG KONG NEON', { x: s.W / 2, y: (s.orientation === 'portrait' ? 0.2 : 0.24) * s.H, alpha: on });
} });

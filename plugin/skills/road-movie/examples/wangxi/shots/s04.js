// s04 —— 升起、片名：镜头升高，车变成一个小点开向落日；片名
wk.shot({ render(ctx, t, s) {
  wk.film.draw(ctx, s, wk.film.cam(s.gt));
  wk.road.grade(ctx, s);
  const portrait = s.orientation === 'portrait';
  wk.road.title(ctx, s, 'WESTBOUND', '往 西 · 公 路 片', { x: (portrait ? 0.08 : 0.08) * s.W, y: (portrait ? 0.82 : 0.74) * s.H, alpha: wk.seg(t, 1.4, 2.2) });
} });

// s04 —— 倾斜、片名：镜头升高、画面倾斜，他走出光圈；片名
wk.shot({ render(ctx, t, s) {
  wk.film.draw(ctx, s, wk.film.cam(s.gt));
  wk.noir.title(ctx, s, '雨夜', 'FILM NOIR · 黑色电影', { x: (s.orientation === 'portrait' ? 0.5 : 0.7) * s.W, y: (s.orientation === 'portrait' ? 0.2 : 0.3) * s.H, alpha: wk.seg(t, 1.5, 2.3) });
} });

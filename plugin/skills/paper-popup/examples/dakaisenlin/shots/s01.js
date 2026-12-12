// s01 —— 翻开：桌上一本红色的书，封面慢慢翻开
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s, wk.film.cam(s.gt)); } });

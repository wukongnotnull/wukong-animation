// s01 —— 星空、行星：深空，星星缓缓漂移，一颗行星的暗面占满下方
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s, wk.film.cam(s.gt)); wk.sf.grade(ctx, s); } });

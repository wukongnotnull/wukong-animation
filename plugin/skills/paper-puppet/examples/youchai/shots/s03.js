// s03 —— 伸手投信、信箱小旗竖起
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.mail, V.full, wk.seg(t, 2.8, 4, 'sineInOut'))); } });

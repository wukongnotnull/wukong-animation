// s01 —— 纸、印墨（黄、橙）、刮板
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s), k = wk.seg(t, 0.4, 2.6); wk.film.scene(ctx, s, wk.film.blend(V.full, V.bottle, wk.seg(t, 3.0, 4, 'sineInOut')), { sun: k, sq: k }); } });

// s02 —— 印墨（红）、套色错位、刮板
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s), k = wk.seg(t, 0.3, 2.5); wk.film.scene(ctx, s, wk.film.blend(V.bottle, V.sea, wk.seg(t, 2.8, 4, 'sineInOut')), { sun: 1, bottle: k, sq: k }); } });

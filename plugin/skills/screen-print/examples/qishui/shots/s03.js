// s03 —— 印墨（蓝、青）、刮板
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s), k = wk.seg(t, 0.2, 2.0); wk.film.scene(ctx, s, wk.film.blend(V.sea, V.full, wk.seg(t, 2.1, 3.5, 'sineInOut')), { sun: 1, bottle: 1, sea: k, sq: k }); } });

// s04 —— 黑版（轮廓、网点、标题）、刮板
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s), k = wk.seg(t, 0.2, 2.2); wk.film.scene(ctx, s, V.full, { sun: 1, bottle: 1, sea: 1, key: k, sq: k }); } });

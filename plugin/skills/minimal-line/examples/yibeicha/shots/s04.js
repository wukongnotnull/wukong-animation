// s04 —— 强调色块（小太阳）、小字
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, V.full, { sun: wk.seg(t, 0.8, 1.6), cap: wk.seg(t, 1.6, 2.4) }); } });

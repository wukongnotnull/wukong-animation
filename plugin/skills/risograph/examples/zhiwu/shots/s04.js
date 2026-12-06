// s04 —— 印好的一页
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, { ...V.full, zoom: 1 + 0.03 * wk.seg(t, 0, 3.5, 'sineInOut') }, { pink: 1, blue: 1, yellow: 1 }); } });

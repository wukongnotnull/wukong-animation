// s03 —— 黄版、网点渐变
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.text, V.full, wk.seg(t, 2.0, 3.5, 'sineInOut')), { pink: 1, blue: 1, yellow: wk.seg(t, 0.2, 2.0) }); } });

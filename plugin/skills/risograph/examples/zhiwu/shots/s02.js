// s02 —— 青蓝版、叠印、错位
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.leaf, V.text, wk.seg(t, 2.8, 4, 'sineInOut')), { pink: 1, blue: wk.seg(t, 0.3, 2.4) }); } });

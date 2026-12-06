// s01 —— 送纸、荧光粉版
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.full, V.leaf, wk.seg(t, 3.0, 4, 'sineInOut')), { feed: wk.seg(t, 0, 1.6), pink: wk.seg(t, 0.2, 1.8) }); } });

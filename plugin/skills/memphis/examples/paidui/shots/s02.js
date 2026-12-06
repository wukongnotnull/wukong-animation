// s02 —— 变形：圆 → 星 → 三角 → 方
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.vg.blend(V.morph, V.full, wk.seg(t, 2.8, 4, 'sineInOut')), { pop: 1, squig: 1, morph: wk.vg.track([[0.3, 0], [1.0, 1, 'cubicInOut'], [1.7, 2, 'cubicInOut'], [2.4, 3, 'cubicInOut']], t) }); } });

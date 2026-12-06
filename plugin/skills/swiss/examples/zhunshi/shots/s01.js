// s01 —— 网格线、标题升起、标签
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.vg.blend(V.full, V.num, wk.seg(t, 3.0, 4, 'sineInOut')), { grid: wk.seg(t, 0.1, 1.4), title: wk.seg(t, 0.9, 1.6), sub: wk.seg(t, 1.4, 2.0) }); } });

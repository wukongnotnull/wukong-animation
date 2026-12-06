// s01 —— 彩纸图形回弹弹出、波浪线画出
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.vg.blend(V.full, V.morph, wk.seg(t, 2.5, 3.5, 'sineInOut')), { pop: wk.seg(t, 0.2, 1.8), squig: wk.seg(t, 1.0, 2.2), morph: wk.seg(t, 2.2, 2.4) > 0 ? 0 : -1 }); } });

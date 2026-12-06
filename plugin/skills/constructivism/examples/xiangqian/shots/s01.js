// s01 —— 楔形、斜条沿对角线冲入
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.vg.blend(V.full, V.word, wk.seg(t, 2.9, 4, 'sineInOut')), { wedge: wk.seg(t, 0.2, 1.4), bars: wk.seg(t, 1.0, 2.4) }); } });

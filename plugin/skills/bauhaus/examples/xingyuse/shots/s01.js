// s01 —— 几何形落下（回弹）
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.vg.blend(V.full, V.close, wk.seg(t, 3.0, 4, 'sineInOut')), {}); } });

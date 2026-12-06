// s03 —— 桌面上长出一片叶
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.vg.blend(V.leaf, V.full, wk.seg(t, 1.9, 3.5, 'sineInOut')), {}); } });

// s02 —— 圆滚动、方旋转、三角转动
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.vg.blend(V.close, V.full, wk.seg(t, 2.6, 4, 'sineInOut')), { roll: wk.vg.track([[0.3, 0], [1.8, 1, 'cubicInOut'], [2.4, 1], [3.6, 0, 'cubicInOut']], t) }); } });

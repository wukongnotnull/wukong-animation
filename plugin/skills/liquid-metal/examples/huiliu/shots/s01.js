// s01 —— 暗色影棚，金属滴一滴滴冒出、轻轻浮动
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s); F.scene(ctx, s, F.blend(V.full, V.pair, wk.seg(t, 2.4, 3.5, 'sineIn') * 0.3)); } });

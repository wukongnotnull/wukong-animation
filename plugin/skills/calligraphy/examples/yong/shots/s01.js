// s01 —— 洒金笺、侧（点）
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s); F.scene(ctx, s, wk.shufa.blend(V.dot, V.mid, wk.seg(t, 2.2, 3.5, 'sineInOut')), t); } });

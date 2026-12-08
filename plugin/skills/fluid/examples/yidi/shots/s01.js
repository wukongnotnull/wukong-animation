// s01 —— 清水、第一滴靛蓝晕开
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s); F.scene(ctx, s, F.blend(V.full, V.near, wk.seg(t, 2.2, 3.5, 'sineIn') * 0.3)); } });

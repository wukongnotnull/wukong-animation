// s02 —— 推近：台面、刻面、火彩、星芒
wk.shot({ render(ctx, t, s) { const F = wk.film, C = F.cams, a = F.blend(C.full, C.near, 0.25); F.scene(ctx, s, t < 3 ? F.blend(a, C.near, wk.seg(t, 0, 2.0, 'sineOut')) : F.blend(C.near, C.mid, wk.seg(t, 3, 4, 'sineIn') * 0.25)); } });

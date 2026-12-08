// s03 —— 变色：蓝宝石、红宝石
wk.shot({ render(ctx, t, s) { const F = wk.film, C = F.cams, a = F.blend(C.near, C.mid, 0.25); F.scene(ctx, s, F.blend(a, C.mid, wk.seg(t, 0, 1.8, 'sineOut'))); } });

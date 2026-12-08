// s01 —— 影棚、四个球依次落下回弹
wk.shot({ render(ctx, t, s) { const F = wk.film, C = F.cams(s.gt); F.scene(ctx, s, F.blend(C.full, C.pair, wk.seg(t, 2.4, 3.5, 'sineIn') * 0.25)); } });

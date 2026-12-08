// s02 —— 推近：两个球靠近、平滑融合
wk.shot({ render(ctx, t, s) { const F = wk.film, C = F.cams(s.gt), a = F.blend(C.full, C.pair, 0.25); F.scene(ctx, s, t < 3 ? F.blend(a, C.pair, wk.seg(t, 0, 2.0, 'sineOut')) : F.blend(C.pair, C.mid, wk.seg(t, 3, 4, 'sineIn') * 0.25)); } });

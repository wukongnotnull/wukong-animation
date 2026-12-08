// s03 —— 汇成一团，长出圆环与圆角方块
wk.shot({ render(ctx, t, s) { const F = wk.film, C = F.cams(s.gt), a = F.blend(C.pair, C.mid, 0.25); F.scene(ctx, s, F.blend(a, C.mid, wk.seg(t, 0, 2.0, 'sineOut'))); } });

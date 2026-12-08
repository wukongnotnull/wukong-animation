// s01 —— 黑暗里亮起，宝石缓转
wk.shot({ render(ctx, t, s) { const F = wk.film, C = F.cams; F.scene(ctx, s, F.blend(C.full, C.near, wk.seg(t, 2.4, 3.5, 'sineIn') * 0.25)); } });

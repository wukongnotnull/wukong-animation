// s01 —— 等距取景、底座、弹出：空底座落下，路和河铺开
wk.shot({ render(ctx, t, s) { const F = wk.film; F.draw(ctx, s, F.blend(F.views.full, F.views.mid, wk.seg(t, 2.6, 3.5, 'sineIn') * 0.15)); } });

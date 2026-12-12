// s01 —— 切开的房间、放进来：地板落下，两面墙立起，家具一件件放进来
wk.shot({ render(ctx, t, s) { const F = wk.film; F.draw(ctx, s, F.blend(F.full, F.mid, wk.seg(t, 3.4, 4, 'sineIn') * 0.15)); } });

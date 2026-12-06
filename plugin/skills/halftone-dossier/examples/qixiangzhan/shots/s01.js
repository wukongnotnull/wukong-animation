// s01 —— 桌面、档案夹、纸页滑出
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.full, V.photo, wk.seg(t, 2.9, 4, 'sineInOut')), { slide: wk.seg(t, 0.6, 2.2) }); } });

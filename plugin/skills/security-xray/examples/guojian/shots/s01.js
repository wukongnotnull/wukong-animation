// s01 —— 行李箱随传送带扫进画面
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s); F.scene(ctx, s, F.blend(V.full, V.near, wk.seg(t, 2.6, 3.5, 'sineIn') * 0.25)); } });

// s03 —— 推得更近：染色体排成一线，细胞缢开
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s); F.scene(ctx, s, F.blend(V.high, V.top, wk.seg(t, 0, 2.2, 'sineInOut'))); } });

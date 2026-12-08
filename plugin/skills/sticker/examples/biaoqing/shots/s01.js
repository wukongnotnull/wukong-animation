// s01 —— 波点底、标题贴纸、六张表情一张张弹出（两帧动图）
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.full, V.one, wk.seg(t, 2.6, 3.5, 'sineIn') * 0.25)); } });

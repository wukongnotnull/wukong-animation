// s01 —— 笔记本纸、地面线、走路循环
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.full, V.near, wk.seg(t, 2.6, 4, 'sineInOut'))); } });

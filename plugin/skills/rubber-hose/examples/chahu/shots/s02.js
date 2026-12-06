// s02 —— 压扁弹起、掀壶盖
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.near, V.face, wk.seg(t, 2.9, 4, 'sineInOut'))); } });

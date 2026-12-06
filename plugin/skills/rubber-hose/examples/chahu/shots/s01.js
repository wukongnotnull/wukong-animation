// s01 —— 舞台、茶壶先生走进来（软管腿）、标题
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.full, V.near, wk.seg(t, 2.4, 3.5, 'sineInOut'))); } });

// s02 —— 走路循环、布景横移、铜扣关节
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.near, V.mail, wk.seg(t, 2.6, 4, 'sineInOut'))); } });

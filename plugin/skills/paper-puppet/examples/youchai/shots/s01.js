// s01 —— 牛皮纸底、布景升起、邮差走进来（一拍二）
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.full, V.near, wk.seg(t, 2.4, 3.5, 'sineInOut'))); } });

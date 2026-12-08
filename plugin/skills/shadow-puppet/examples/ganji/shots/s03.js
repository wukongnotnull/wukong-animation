// s03 —— 鸡扑腾、羽毛、翻面回头
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.near, V.full, wk.seg(t, 1.7, 3.5, 'sineInOut'))); } });

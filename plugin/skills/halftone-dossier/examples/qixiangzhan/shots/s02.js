// s02 —— 网点照片显影
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.photo, V.text, wk.seg(t, 2.1, 4, 'sineInOut')), { slide: 1, develop: wk.seg(t, 0.1, 2.0, 'sineInOut') }); } });

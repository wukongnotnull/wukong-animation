// s01 —— 背景、团子蹦进来、挥手、气泡字
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.full, V.near, wk.seg(t, 2.4, 3.5, 'sineInOut'))); } });

// s02 —— 吐司飞来、星星眼、小星星
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.near, V.face, wk.seg(t, 2.8, 4, 'sineInOut'))); } });

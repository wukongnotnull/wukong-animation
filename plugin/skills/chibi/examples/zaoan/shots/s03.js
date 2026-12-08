// s03 —— 咬一口、鼓腮嚼、爱心
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.face, V.full, wk.seg(t, 2.2, 3.5, 'sineInOut'))); } });

// s02 —— 斜排大字冲出
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.vg.blend(V.word, V.ring, wk.seg(t, 2.6, 4, 'sineInOut')), { wedge: 1, bars: 1, word: wk.seg(t, s.cueIn('冲出'), s.cueOut('冲出')) }); } });

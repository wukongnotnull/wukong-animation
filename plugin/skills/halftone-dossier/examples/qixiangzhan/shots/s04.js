// s04 —— 印章
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, V.full, { slide: 1, develop: 1, type: 1, redact: 1, stamp: wk.seg(t, s.cueIn('盖章'), s.cueOut('盖章')) }); } });

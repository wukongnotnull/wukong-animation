// s04 —— 标语
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, V.full, { wedge: 1, bars: 1, word: 1, rings: 1, arrows: 1, factory: 1, slogan: wk.seg(t, 0.3, 1.6) }); } });

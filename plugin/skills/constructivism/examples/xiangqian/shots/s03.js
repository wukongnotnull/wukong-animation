// s03 —— 圆环、箭头放射、工厂升起
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.vg.blend(V.ring, V.full, wk.seg(t, 1.8, 3.5, 'sineInOut')), { wedge: 1, bars: 1, word: 1, rings: wk.seg(t, 0, 0.8), arrows: wk.seg(t, 0.5, 1.6), factory: wk.seg(t, 1.6, 2.8) }); } });

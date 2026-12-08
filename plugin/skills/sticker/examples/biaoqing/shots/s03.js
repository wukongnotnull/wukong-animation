// s03 —— 移到「哈哈哈」和「爱了」：抖动与脉动
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s), F = wk.film; const a = F.blend(V.one, V.pair, 0.3); wk.film.scene(ctx, s, t < 2.4 ? F.blend(a, V.pair, wk.seg(t, 0, 1.6, 'sineOut')) : F.blend(V.pair, V.full, wk.seg(t, 2.4, 3.5, 'sineIn') * 0.3)); } });

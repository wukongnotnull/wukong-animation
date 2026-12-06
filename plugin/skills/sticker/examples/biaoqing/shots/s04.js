// s04 —— 拉回全景：挨个蹦、大贴纸贴上
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s), F = wk.film; wk.film.scene(ctx, s, F.blend(F.blend(V.pair, V.full, 0.3), V.full, wk.seg(t, 0, 1.4, 'sineOut'))); } });

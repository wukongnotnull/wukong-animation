// s03 —— 两色相混；金黄滴入
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s), a = F.blend(V.near, V.mid, 0.3); F.scene(ctx, s, F.blend(a, V.mid, wk.seg(t, 0, 1.8, 'sineOut'))); } });

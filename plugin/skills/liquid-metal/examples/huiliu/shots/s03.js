// s03 —— 所有金属滴汇到中间，成为一大团
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s), a = F.blend(V.pair, V.mid, 0.3); F.scene(ctx, s, F.blend(a, V.mid, wk.seg(t, 0, 1.8, 'sineOut'))); } });

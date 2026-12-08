// s02 —— 推近：两滴靠近、粘连、相融
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s), a = F.blend(V.full, V.pair, 0.3); F.scene(ctx, s, t < 3 ? F.blend(a, V.pair, wk.seg(t, 0, 1.6, 'sineOut')) : F.blend(V.pair, V.mid, wk.seg(t, 3, 4, 'sineIn') * 0.3)); } });

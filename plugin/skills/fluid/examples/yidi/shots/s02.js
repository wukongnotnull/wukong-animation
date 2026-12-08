// s02 —— 推近看丝缕；朱红滴入
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s), a = F.blend(V.full, V.near, 0.3); F.scene(ctx, s, t < 3 ? F.blend(a, V.near, wk.seg(t, 0, 1.8, 'sineOut')) : F.blend(V.near, V.mid, wk.seg(t, 3, 4, 'sineIn') * 0.3)); } });

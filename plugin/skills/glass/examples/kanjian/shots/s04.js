// s04 —— 拉回全景，玻璃横条落下，片名
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s); F.scene(ctx, s, F.blend(V.mid, V.full, wk.seg(t, 0, 1.6, 'sineInOut'))); } });

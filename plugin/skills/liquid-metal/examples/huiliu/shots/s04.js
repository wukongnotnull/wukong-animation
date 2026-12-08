// s04 —— 拉回全景：金属流进字的模具，成为两个字
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s); F.scene(ctx, s, F.blend(V.mid, V.full, wk.seg(t, 0, 1.4, 'sineInOut'))); } });

// s02 —— 列首特写、字符变换
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s); F.scene(ctx, s, F.blend(V.close, V.mid, wk.seg(t, 2.2, 3.5, 'sineInOut')), { rain: 0.75, hero: F.hero(s), focus: 1 - wk.seg(t, 2.2, 3.5, 'sineInOut') }); } });

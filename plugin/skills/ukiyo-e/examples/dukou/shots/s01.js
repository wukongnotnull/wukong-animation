// s01 —— 和纸、墨线版、水纹
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s); F.scene(ctx, s, wk.ukiyo.blend(V.full, V.mid, wk.seg(t, 2.9, 4, 'sineInOut')), { ink: wk.seg(t, 0.2, 3.2, 'sineInOut'), ripple: wk.seg(t, 2.0, 3.4) }); } });

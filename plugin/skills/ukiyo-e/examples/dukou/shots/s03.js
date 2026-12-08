// s03 —— 卷浪、浪沫爪、水纹
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s); F.scene(ctx, s, wk.ukiyo.blend(V.close, V.full, wk.seg(t, 2.0, 4, 'sineInOut')), { plates: { loess: 1, ochre: 1, pink: 1, indigo: 1, vermilion: 1, prussian: 1 } }); } });

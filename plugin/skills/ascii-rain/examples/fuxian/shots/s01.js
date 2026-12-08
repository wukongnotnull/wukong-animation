// s01 —— 字符雨、远近两层、雨后期
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s); F.scene(ctx, s, F.blend(V.full, V.close, wk.seg(t, 2.5, 4, 'sineInOut')), { density: 0.4 + 0.6 * wk.seg(t, 0, 2.2, 'sineInOut'), rain: 1 - 0.25 * wk.seg(t, 2.5, 4), hero: F.hero(s), focus: wk.seg(t, 2.6, 4, 'sineInOut') }); } });

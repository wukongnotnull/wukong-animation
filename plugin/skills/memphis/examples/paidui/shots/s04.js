// s04 —— 全体跳动、时间地点
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); const mid = { cx: s.W / 2, cy: 0.42 * s.H, zoom: 1.25 }; wk.film.scene(ctx, s, wk.vg.blend(mid, V.full, wk.seg(t, 0, 1.2, 'sineInOut')), { pop: 1, squig: 1, morph: 3, title: 1, dance: wk.seg(t, 0.6, 1.2), info: wk.seg(t, 1.0, 1.6) }); } });

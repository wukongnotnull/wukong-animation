// s03 —— 标题逐字回弹
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); const mid = { cx: s.W / 2, cy: 0.42 * s.H, zoom: 1.25 }; wk.film.scene(ctx, s, wk.vg.blend(V.full, mid, wk.seg(t, 0, 1.4, 'sineInOut')), { pop: 1, squig: 1, morph: 3, title: wk.seg(t, 0.6, 2.0) }); } });

// s03 —— 重新排列成人形
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); const near = { cx: 0.62 * s.W, cy: 0.52 * s.H, zoom: 1.25 }; wk.film.scene(ctx, s, wk.vg.blend(V.full, near, wk.seg(t, 0.4, 2.6, 'sineInOut')), {}); } });

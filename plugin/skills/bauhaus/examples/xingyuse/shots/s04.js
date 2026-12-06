// s04 —— 标题
wk.shot({ render(ctx, t, s) { const near = { cx: 0.62 * s.W, cy: 0.52 * s.H, zoom: 1.25 }, full = { cx: s.W / 2, cy: s.H / 2, zoom: 1 }; wk.film.scene(ctx, s, wk.vg.blend(near, full, wk.seg(t, 0, 1.2, 'sineInOut')), { title: wk.seg(t, 1.0, 2.0) }); } });

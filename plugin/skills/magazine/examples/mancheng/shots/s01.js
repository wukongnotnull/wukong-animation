// s01 —— 跨页纸面、大图揭开、栏目标签、大标题升起
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.vg.blend(V.full, V.photo, wk.seg(t, 2.6, 4, 'sineInOut')), { photo: wk.seg(t, 0.1, 1.5), label: wk.seg(t, 1.2, 1.9), head: wk.seg(t, 1.5, 2.6), folio: wk.seg(t, 0.2, 0.8) }); } });

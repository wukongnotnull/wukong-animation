// s03 —— 缓拉、横线、正文逐行升起
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.vg.blend(V.num, V.full, wk.seg(t, 0, 3.5, 'sineInOut')), { grid: 1, title: 1, sub: 1, num: 1, rule: wk.seg(t, 0.6, 1.8), body: wk.seg(t, 1.2, 2.8) }); } });

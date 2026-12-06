// s04 —— 时钟、页脚
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, V.full, { grid: 1, title: 1, sub: 1, num: 1, rule: 1, body: 1, clock: wk.seg(t, 0.2, 2.6, 'sineInOut'), foot: wk.seg(t, 1.8, 2.4) }); } });

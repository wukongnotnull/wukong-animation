// s01 —— 演播室底、斜向条带、定版、扫屏
wk.shot({ render(ctx, t, s) { wk.film.slate(ctx, s, { bands: wk.seg(t, 0.1, 2.0), title: wk.seg(t, 0.7, 2.7), en: 'MORNING REPORT', sub: '每天 07:30', sample: wk.seg(t, 0.4, 0.9) }); } });

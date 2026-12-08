// s04 —— 跳舞、圈出
wk.shot({ render(ctx, t, s) { wk.film.scene(ctx, s, wk.film.views(s).full, { iris: t < 1.4 ? 1 : 0.62 - 0.4 * wk.seg(t, 1.4, 3.6, 'sineInOut') }); } });

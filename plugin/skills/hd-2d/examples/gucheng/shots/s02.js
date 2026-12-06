// s02 —— 旅人行走、视差横移
wk.shot({ render(ctx, t, s) { const cam = 16 + t * 14; wk.film.scene(ctx, s, { cam, heroX: 60 + 4 * 0 + t * 22, walking: true, zoom: 1.1 + 0.2 * wk.ease.sineInOut(wk.seg(t, 0, 4)), cy: 100 + 10 * wk.ease.sineInOut(wk.seg(t, 0, 4)) }); } });

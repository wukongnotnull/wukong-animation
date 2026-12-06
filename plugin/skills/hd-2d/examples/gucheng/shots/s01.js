// s01 —— 三层布景、景深虚化、光束、光尘、片名
wk.shot({ render(ctx, t, s) { wk.film.scene(ctx, s, { cam: t * 4, heroX: 60, title: wk.seg(t, 0.8, 1.8) * (1 - wk.seg(t, 3.0, 3.8)), zoom: 1 + 0.1 * wk.ease.sineInOut(wk.seg(t, 2.5, 4)), cy: 90 + 10 * wk.ease.sineInOut(wk.seg(t, 2.5, 4)) }); } });

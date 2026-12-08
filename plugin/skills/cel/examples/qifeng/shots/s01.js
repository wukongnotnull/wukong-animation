// s01 —— 背景天空、草坡、围巾少女（飘带）、片名
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.full, V.near, wk.seg(t, 2.3, 3.5, 'sineInOut'))); wk.cel.title(ctx, '起风的山坡', { x: 0.56 * s.W, y: 0.3 * s.H, size: 110 * s.u, k: wk.seg(t, 0.6, 1.3) * (1 - wk.seg(t, 2.0, 2.5)) }); } });

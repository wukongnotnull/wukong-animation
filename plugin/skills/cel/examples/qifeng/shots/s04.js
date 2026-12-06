// s04 —— 纸飞机飞远、速度线、挥手、片尾字
wk.shot({ render(ctx, t, s) { wk.film.scene(ctx, s, wk.film.views(s).full); wk.cel.speed(ctx, s, s.gt, wk.seg(t, 0.2, 0.8) * (1 - wk.seg(t, 2.0, 2.8)) * 0.6); wk.cel.title(ctx, '风起了。', { x: 0.62 * s.W, y: 0.44 * s.H, size: 90 * s.u, k: wk.seg(t, 2.2, 3.0) }); } });

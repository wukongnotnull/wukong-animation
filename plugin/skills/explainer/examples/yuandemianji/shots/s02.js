// s02 —— 切开、重新拼好：圆切成十二块扇形，一块块挪出来，拼成一排
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s); wk.ex.caption(ctx, s, '切成十二块，尖朝上朝下交替排开', { k: wk.seg(t, 0.8, 1.3) }); } });

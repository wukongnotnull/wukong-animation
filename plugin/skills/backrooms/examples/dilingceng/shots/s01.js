// s01 —— 手持、录像带：录像开始，一条黄色的走廊，日光灯嗡嗡响
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s, { tracking: 1 - wk.seg(t, 0, 0.6) }); } });

// s01 —— 一笔线：沿桌面走来，爬上杯壁，划过半道杯沿
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.vg.blend(V.full, V.steam, wk.seg(t, 2.4, 4, 'sineInOut')), {}); } });

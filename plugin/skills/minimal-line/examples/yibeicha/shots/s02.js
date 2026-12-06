// s02 —— 线升起成热气又落回，绕出把手，茶杯完成
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.vg.blend(V.steam, V.leaf, wk.seg(t, 2.4, 4, 'sineInOut')), {}); } });

// s01 —— 幕布、灯光、贴幕（祥云、山石、树滑入）、地台
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.full, V.mid, wk.seg(t, 3.0, 4, 'sineInOut'))); } });

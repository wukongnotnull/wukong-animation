// s03 —— 切角眼眨眼、吹口哨、音符
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.face, V.full, wk.seg(t, 2.0, 3.5, 'sineInOut'))); } });

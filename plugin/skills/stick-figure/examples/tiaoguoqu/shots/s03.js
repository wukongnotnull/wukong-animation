// s03 —— 助跑、起跳、虚线轨迹、落地
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.mid, V.full, wk.seg(t, 2.2, 3.5, 'sineInOut'))); } });

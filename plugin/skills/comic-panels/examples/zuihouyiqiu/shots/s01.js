// s01 —— 稿纸、铅笔框、第一格砸入（球场、记分牌、剪影）、缓推
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.full, V.A, wk.seg(t, 0.9, 3.5, 'sineInOut'))); } });

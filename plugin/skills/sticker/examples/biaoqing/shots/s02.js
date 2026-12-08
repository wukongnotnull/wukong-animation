// s02 —— 推近到「收到！」：模切白边、投影、两帧来回
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s), F = wk.film; const a = F.blend(V.full, V.one, 0.25); wk.film.scene(ctx, s, t < 2.6 ? F.blend(a, V.one, wk.seg(t, 0, 1.8, 'sineOut')) : F.blend(V.one, V.pair, wk.seg(t, 2.6, 4, 'sineIn') * 0.3)); } });

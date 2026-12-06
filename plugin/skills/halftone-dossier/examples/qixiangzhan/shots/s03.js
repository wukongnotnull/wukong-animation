// s03 —— 打字机文字、涂黑
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.film.blend(V.text, V.full, wk.seg(t, 2.4, 3.5, 'sineInOut')), { slide: 1, develop: 1, type: wk.seg(t, 0, 2.0), redact: wk.seg(t, 1.9, 2.6) }); } });

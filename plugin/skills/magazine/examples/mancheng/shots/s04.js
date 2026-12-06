// s04 —— 缓拉回跨页、引文滑入
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.vg.blend(V.text, V.full, wk.seg(t, 0, 1.8, 'sineInOut')), { photo: 1, label: 1, head: 1, folio: 1, sun: 1, lit: 1, cap: 1, deck: 1, drop: 1, body: 1, quote: wk.seg(t, 1.4, 2.2) }); } });

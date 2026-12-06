// s03 —— 缓移到右页：导语、首字下沉、分栏正文
wk.shot({ render(ctx, t, s) { const V = wk.film.views(s); wk.film.scene(ctx, s, wk.vg.blend(V.photo, V.text, wk.seg(t, 0, 3.2, 'sineInOut')), { photo: 1, label: 1, head: 1, folio: 1, sun: 1, lit: 1, cap: 1, deck: wk.seg(t, 1.2, 2.0), drop: wk.seg(t, 1.8, 2.2), body: wk.seg(t, 2.0, 3.4) }); } });

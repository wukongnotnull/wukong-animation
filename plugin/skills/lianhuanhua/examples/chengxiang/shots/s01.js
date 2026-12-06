// s01 —— 第 1 页：画框描出、白描一笔笔勾出、说明文字逐字排出
wk.shot({ render(ctx, t, s) { wk.film.page(ctx, s, 0, s.gt - wk.film.START[0], wk.seg(t, 0.8, 3.5, 'sineInOut')); } });

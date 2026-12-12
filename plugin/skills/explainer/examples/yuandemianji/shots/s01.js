// s01 —— 当场画出、标注：黑板上画出一个圆，标出半径 r
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s); wk.ex.caption(ctx, s, '一个圆，半径是 r', { k: wk.seg(t, 2.4, 2.9) }); } });

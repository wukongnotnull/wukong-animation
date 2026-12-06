// s01 —— 灰度作画、星、月、海、1-bit 抖动
wk.shot({ render(ctx, t, s) { wk.onebit.present(ctx, s, wk.film.draw(s, { title: wk.seg(t, 1.0, 2.0) * (1 - wk.seg(t, 3.0, 3.8)), boatX: 60 + t * 6 })); } });

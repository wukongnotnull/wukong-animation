// s01 —— 招牌亮起、调色：夜里的窄街，两侧的霓虹招牌一块块亮起
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s, wk.film.cam(s.gt)); } });

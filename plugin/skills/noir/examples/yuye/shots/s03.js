// s03 —— 百叶窗：楼上的百叶窗慢慢打开，条纹影子落在他身上
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s, wk.film.cam(s.gt)); } });

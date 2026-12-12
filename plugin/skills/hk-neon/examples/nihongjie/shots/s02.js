// s02 —— 抽帧叠印：一辆红色的士从街上开过，拖着残影
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s, wk.film.cam(s.gt), { smear: true }); } });

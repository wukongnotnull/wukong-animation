// s02 —— 跟拍、电线杆：镜头贴着车侧跟拍，电线杆一根根掠过
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s, wk.film.cam(s.gt)); wk.road.grade(ctx, s); } });

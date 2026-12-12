// s01 —— 天空、公路：黄昏的沙漠公路伸向地平线，一辆老车从远处开来
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s, wk.film.cam(s.gt)); wk.road.grade(ctx, s); } });

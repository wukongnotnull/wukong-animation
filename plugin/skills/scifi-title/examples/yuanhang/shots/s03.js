// s03 —— 飞船：一艘飞船从镜头旁掠过，飞向恒星
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s, wk.film.cam(s.gt)); wk.sf.grade(ctx, s); } });

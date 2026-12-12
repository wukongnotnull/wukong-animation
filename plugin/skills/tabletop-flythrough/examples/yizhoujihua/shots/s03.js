// s03 —— 抬起：穿到「周三」卡，卡上的柱状图里本周最高的一天高亮
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s, wk.film.cam(s.gt)); } });

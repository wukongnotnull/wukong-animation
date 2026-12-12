// s02 —— 日出、镜头光：恒星从行星边缘后升起，大气亮起一道弧光
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s, wk.film.cam(s.gt)); wk.sf.grade(ctx, s); } });

// s02 —— 低飞、抬起：相机低飞到「周一」卡，它抬起来转向镜头
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s, wk.film.cam(s.gt)); } });

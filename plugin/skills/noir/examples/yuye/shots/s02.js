// s02 —— 剪影：帽檐与肩膀的剪影，雨从光里落下
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s, wk.film.cam(s.gt)); } });

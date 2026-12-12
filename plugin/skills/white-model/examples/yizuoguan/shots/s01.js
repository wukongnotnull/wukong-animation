// s01 —— 等高线：模型桌上，等高线地形一层层叠起
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s, wk.film.cam(s.gt)); } });

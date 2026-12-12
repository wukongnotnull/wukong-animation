// s01 —— 纸、折痕：桌上一张红纸，沿对角线对折，再对折
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s, wk.film.cam(s.gt)); } });

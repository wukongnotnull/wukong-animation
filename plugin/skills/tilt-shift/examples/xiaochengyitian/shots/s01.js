// s01 —— 俯拍、移轴虚化：高处俯看小城的早晨，只有中间一条街是清楚的
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s, wk.film.cam(s.gt)); } });

// s01 —— 冬夜小屋全景：漏热的窗与门、烟囱热气
wk.shot({ render(ctx, t, s) { const F = wk.film, V = F.views(s); F.scene(ctx, s, F.blend(V.full, V.win, wk.seg(t, 2.4, 3.5, 'sineIn') * 0.25)); } });

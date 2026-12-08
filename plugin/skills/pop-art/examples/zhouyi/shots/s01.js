// s01 —— 放射线、网点（由小变大）、形与网点阴影（闹钟）、爆炸框、拟声大字、一拍一换、漫画格
wk.shot({ render(ctx, t, s) { wk.popart.paper(ctx, s); wk.film.alarm(ctx, s, s.gt); wk.popart.panel(ctx, s); } });

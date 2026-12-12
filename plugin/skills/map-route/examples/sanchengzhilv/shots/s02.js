// s02 —— 路线、里程：推近第一段，路线从青港画到云岭，小飞机在笔头
wk.shot({ render(ctx, t, s) { const { km } = wk.film.draw(ctx, s); wk.mr.odometer(ctx, s, km, '第一段 · 青港 → 云岭', { x: 60 * s.u, y: s.H - 200 * s.u, alpha: wk.seg(t, 0.5, 1.0) }); } });

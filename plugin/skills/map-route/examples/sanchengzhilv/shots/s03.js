// s03 —— 路线、里程：镜头紧跟飞机走第二段，云岭到白沙，里程滚动
wk.shot({ render(ctx, t, s) { const { km } = wk.film.draw(ctx, s); wk.mr.odometer(ctx, s, km, '第二段 · 云岭 → 白沙', { x: 60 * s.u, y: s.H - 200 * s.u }); } });

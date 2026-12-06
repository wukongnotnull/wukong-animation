// 全片同一张海报：12 栏网格上的标题、大数字、说明、时钟。
(function () {
  const S = wk.swiss, V = wk.vg, P = wk.swiss.palette;
  wk.film = {
    views(s) { const g = S.grid(s), r = g(0, 2, 7, 3); return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, num: { cx: r.x + r.w * 0.45, cy: r.y + r.h * 0.5, zoom: 1.6 }, text: { cx: s.W * 0.62, cy: s.H * 0.62, zoom: 1.3 } }; },
    /** st: { grid, title, sub, num, rule, body, clock, foot } */
    scene(ctx, s, v, st) {
      const u = s.u, g = S.grid(s);
      ctx.save();
      V.view(ctx, s, v);
      S.paper(ctx, s);
      S.gridLines(ctx, s, g, st.grid ?? 0);
      const t1 = g(0, 0, 6, 2);
      S.title(ctx, '准时', { x: t1.x, y: t1.y + 150 * u, size: 170 * u, rise: st.title ?? 0 });
      S.label(ctx, 'On time, every time', { x: t1.x + 6 * u, y: t1.y + 205 * u, size: 26 * u, rise: st.sub ?? 0, color: P.red });
      const n = g(0, 3, 8, 3);
      if ((st.num ?? 0) > 0) S.roll(ctx, '07:45', { x: n.x - 8 * u, y: n.y + n.h * 0.95, size: 330 * u, k: st.num });
      S.rule(ctx, g(0, 6).x, g(0, 6).y + 30 * u, g(0, 6, 12).w, st.rule ?? 0, 14 * u, P.red);
      const b = g(8, 3, 4, 3);
      S.label(ctx, 'Line 7 · Northbound', { x: b.x, y: b.y + 30 * u, size: 22 * u, rise: st.body ?? 0 });
      S.body(ctx, '第一班车早上七点四十五分从总站出发，每十二分钟一班。全程十四站，误差不超过三十秒。', { x: b.x, y: b.y + 90 * u, w: b.w, size: 30 * u, progress: st.body ?? 0 });
      const c = g(9, 0, 3, 2);
      S.clock(ctx, s, c.x + c.w / 2, c.y + c.h / 2, Math.min(c.w, c.h) * 0.42, st.clock ?? 0, (st.clock ?? 0) * Math.PI * 2);
      const f = g(0, 7, 12);
      S.label(ctx, 'Metro Timetable  ·  2026  ·  No. 07', { x: f.x, y: f.y + f.h * 0.6, size: 20 * u, rise: st.foot ?? 0, color: P.gray });
      ctx.restore();
    },
  };
})();

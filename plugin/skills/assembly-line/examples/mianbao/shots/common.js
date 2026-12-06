// 全片同一条流水线：四个工位，面包匀速经过、逐站变样。东西的位置是全片时间的纯函数。
(function () {
  const F = wk.factory, L = wk.line, P = wk.factory.palette;
  const START = 2.8; // 开机时刻（全片时间）
  function geo(s) {
    const u = s.u, y = 0.66 * s.H, x0 = 0.06 * s.W, x1 = 0.96 * s.W;
    const st = [
      { x: 0.2 * s.W, num: 1, name: '压面', color: P.c1, kind: 'press' },
      { x: 0.42 * s.W, num: 2, name: '成型', color: P.c2, kind: 'press' },
      { x: 0.64 * s.W, num: 3, name: '烘烤', color: P.c3, kind: 'oven' },
      { x: 0.86 * s.W, num: 4, name: '装袋', color: P.c4, kind: 'press' },
    ];
    return { u, y, x0, x1, st, speed: 130 * u, spacing: 150 * u };
  }
  wk.film = {
    views(s) {
      return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, press: { cx: 0.32 * s.W, cy: 0.52 * s.H, zoom: 1.8 }, oven: { cx: 0.64 * s.W, cy: 0.5 * s.H, zoom: 1.4 } };
    },
    blend: L.blendView,
    /** st: { belt, stations, run（0/1 是否开机）, counter, title } */
    scene(ctx, s, v, st) {
      const g = geo(s), u = g.u, run = Math.max(0, s.gt - START);
      F.bg(ctx, s);
      ctx.save();
      L.view(ctx, s, v);
      F.belt(ctx, { x0: g.x0, x1: g.x1, y: g.y, offset: run * g.speed, draw: st.belt ?? 0, u });
      const items = run > 0 ? F.flow({ x0: g.x0, x1: g.x1, speed: g.speed, spacing: g.spacing, gt: run, stations: g.st.map((q) => q.x), count: 40 }) : [];
      items.forEach((it) => { if (!(g.st[2].x - 100 * u < it.x && it.x < g.st[2].x + 100 * u)) F.item(ctx, { x: it.x, y: g.y, stage: it.stage, size: 52 * u, u }); });
      g.st.forEach((q, i) => {
        const near = items.some((it) => Math.abs(it.x - q.x) < 24 * u);
        F.station(ctx, { x: q.x, y: g.y - 6 * u, w: 200 * u, h: 270 * u, num: q.num, name: q.name, color: q.color, kind: q.kind, active: near ? 1 : 0, draw: wk.stagger(st.stations ?? 0, i, 4, 0, 1, 0.5), u });
      });
      ctx.restore();
      // 越过第 4 工位的个数
      const crossed = g.speed * run - (g.st[3].x - g.x0);
      const done = run > 0 && crossed > 0 ? Math.floor(crossed / g.spacing) + 1 : 0;
      F.counter(ctx, '已装袋', done, { x: 0.82 * s.W, y: 0.1 * s.H, progress: st.counter ?? 0, u });
      F.title(ctx, '一个面包的流水线', { x: 0.05 * s.W, y: 0.1 * s.H, size: 54 * u, progress: st.title ?? 0 });
    },
  };
})();

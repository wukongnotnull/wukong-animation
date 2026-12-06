// 全片同一张图：一座岛的等高线、海面排线、登山路线。
(function () {
  const K = wk.plotter, L = wk.line, P = wk.plotter.palette;
  function height(s) {
    const n = wk.noise(11), cx = 0.55 * s.W, cy = 0.55 * s.H, sc = s.H;
    return (x, y) => {
      const a = Math.exp(-(((x - cx) / (0.22 * sc)) ** 2 + ((y - cy) / (0.17 * sc)) ** 2));
      const b = 0.7 * Math.exp(-(((x - cx + 0.2 * sc) / (0.12 * sc)) ** 2 + ((y - cy - 0.08 * sc) / (0.1 * sc)) ** 2));
      return a + b + 0.08 * n.fbm2(x / (0.12 * sc), y / (0.12 * sc), 3);
    };
  }
  function data(s) {
    const box = [0.12 * s.W, 0.2 * s.H, 0.95 * s.W, 0.93 * s.H];
    const levels = Array.from({ length: 10 }, (_, i) => 0.12 + i * 0.09);
    const lines = K.contours(`island:${s.W}x${s.H}`, height(s), levels, box, 7 * s.u);
    const coast = lines.filter((l) => l.level === levels[0]).sort((a, b) => b.pts.length - a.pts.length)[0];
    return { box, lines, coast };
  }
  wk.film = {
    views(s) {
      return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, peak: { cx: 0.55 * s.W, cy: 0.55 * s.H, zoom: 1.8 }, coast: { cx: 0.5 * s.W, cy: 0.58 * s.H, zoom: 1.3 } };
    },
    blend: L.blendView,
    /** st: { frame, title, contours, sea, route, marks, pen: 'ink'|'red'|null } */
    scene(ctx, s, v, st) {
      const u = s.u, Dt = data(s);
      ctx.save();
      L.view(ctx, s, v);
      K.paper(ctx, s);
      let tip = null;
      const m = 90 * u;
      tip = K.plot(ctx, [[[m, m], [s.W - m, m], [s.W - m, s.H - m], [m, s.H - m], [m, m]]], { progress: st.frame ?? 0, width: 2 * u, u }) || tip;
      if ((st.title ?? 0) > 0) K.write(ctx, '等高线 · 无名岛', { x: m + 30 * u, y: m + 70 * u, size: 54 * u, progress: st.title, u });
      const t2 = K.plot(ctx, Dt.lines.map((l) => l.pts), { progress: st.contours ?? 0, width: 1.5 * u, u });
      if ((st.contours ?? 0) > 0 && (st.contours ?? 0) < 1) tip = t2;
      if ((st.sea ?? 0) > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(m + 4 * u, 0.2 * s.H, s.W - 2 * m - 8 * u, s.H - m - 0.2 * s.H - 4 * u);
        Dt.coast.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.clip('evenodd');
        const sea = K.hatchLines([[m, 0.2 * s.H], [s.W - m, 0.2 * s.H], [s.W - m, s.H - m], [m, s.H - m]], 12 * u);
        const t3 = K.plot(ctx, sea, { progress: st.sea, width: 1 * u, u });
        ctx.restore();
        if (st.sea < 1) tip = t3;
      }
      if ((st.route ?? 0) > 0) {
        const route = [[0.3 * s.W, 0.82 * s.H], [0.36 * s.W, 0.72 * s.H], [0.42 * s.W, 0.7 * s.H], [0.47 * s.W, 0.62 * s.H], [0.52 * s.W, 0.6 * s.H], [0.55 * s.W, 0.55 * s.H]];
        const tr = L.path(ctx, route, { color: P.red, width: 3 * u, dash: [12 * u, 7 * u], progress: st.route });
        if (st.route < 1) tip = tr;
      }
      if ((st.marks ?? 0) > 0) {
        const k = st.marks;
        L.path(ctx, [[0.55 * s.W - 12 * u, 0.55 * s.H + 8 * u], [0.55 * s.W, 0.55 * s.H - 12 * u], [0.55 * s.W + 12 * u, 0.55 * s.H + 8 * u]], { color: P.red, width: 2.4 * u, closed: true, progress: wk.seg(k, 0, 0.4) });
        K.write(ctx, '1724', { x: 0.55 * s.W + 20 * u, y: 0.55 * s.H - 16 * u, size: 30 * u, progress: wk.seg(k, 0.3, 0.7), color: P.red, family: 'Inter', u });
        const sx = s.W - m - 330 * u, sy = s.H - m - 40 * u;
        L.path(ctx, [[sx, sy], [sx + 300 * u, sy]], { color: P.ink, width: 2 * u, progress: wk.seg(k, 0.5, 0.8) });
        for (let i = 0; i <= 3; i++) L.path(ctx, [[sx + i * 100 * u, sy - 10 * u], [sx + i * 100 * u, sy + 10 * u]], { color: P.ink, width: 2 * u, progress: wk.seg(k, 0.6, 0.85) });
        K.write(ctx, '0      1      2      3 km', { x: sx - 6 * u, y: sy + 40 * u, size: 22 * u, progress: wk.seg(k, 0.7, 1), family: 'Inter', u });
      }
      K.arm(ctx, s, { tip, color: st.pen === 'red' ? P.red : P.ink, u });
      ctx.restore();
    },
  };
})();

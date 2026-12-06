// 全片同一张说明书：2 × 2 四个步骤格。
(function () {
  const M = wk.manual, L = wk.line;
  function panels(s) {
    const u = s.u, m = 80 * u, gap = 36 * u, w = (s.W - 2 * m - gap) / 2, h = (s.H - 2 * m - gap) / 2;
    return [0, 1, 2, 3].map((i) => ({ x: m + (i % 2) * (w + gap), y: m + Math.floor(i / 2) * (h + gap), w, h, num: i + 1 }));
  }
  const camOf = (p, s, dx = 0, dy = 0) => L.iso({ ox: p.x + p.w * (0.5 + dx), oy: p.y + p.h * (0.36 + dy), k: 46 * s.u });
  wk.film = {
    views(s) {
      const ps = panels(s);
      // 取景不越出纸外：中心限制在 [W / 2z, W − W / 2z] 之内
      const c = (p, z) => ({ cx: wk.clamp(p.x + p.w / 2, s.W / (2 * z), s.W - s.W / (2 * z)), cy: wk.clamp(p.y + p.h / 2, s.H / (2 * z), s.H - s.H / (2 * z)), zoom: z });
      return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, p2: c(ps[1], 2.0), p3: c(ps[2], 1.5) };
    },
    blend: L.blendView,
    /** st: { frames, p1, p2, p3, p4, done } */
    scene(ctx, s, v, st) {
      const u = s.u, ps = panels(s);
      ctx.save();
      L.view(ctx, s, v);
      M.bg(ctx, s);
      ps.forEach((p, i) => M.panel(ctx, { ...p, progress: wk.stagger(st.frames ?? 0, i, 4, 0, 1, 0.5), u }));
      // 1：零件清点
      const k1 = st.p1 ?? 0;
      if (k1 > 0) {
        const C = camOf(ps[0], s, -0.18, 0.12);
        M.block(ctx, C, { x: -1.5, y: -1.5, w: 3, d: 3, h: 0.45, grow: wk.seg(k1, 0, 0.4), u });
        const C2 = camOf(ps[0], s, 0.22, 0.02);
        for (let i = 0; i < 4; i++) M.cylinder(ctx, C2, { x: i * 0.55, y: -i * 0.15, z: 0, h: 3.0, r: 9 * u, grow: wk.stagger(wk.seg(k1, 0.3, 0.8), i, 4, 0, 1, 0.5), u });
        M.count(ctx, '×4', { x: ps[0].x + ps[0].w * 0.86, y: ps[0].y + ps[0].h * 0.82, progress: wk.seg(k1, 0.8, 1), u });
      }
      // 2：凳腿插进凳面（凳面朝下）
      const k2 = st.p2 ?? 0;
      if (k2 > 0 || (st.p3 ?? 0) > 0) {
        const C = camOf(ps[1], s, 0, 0.2);
        M.block(ctx, C, { x: -1.5, y: -1.5, w: 3, d: 3, h: 0.45, grow: Math.max(k2 > 0 ? 1 : 0, 1), u });
        const drop = 2.6 * (1 - wk.ease.cubicInOut(wk.seg(k2, 0.3, 0.85)));
        M.track(ctx, [C(1.1, 1.1, 3.6), C(1.1, 1.1, 0.5)], { u, progress: wk.seg(k2, 0.1, 0.4) });
        M.cylinder(ctx, C, { x: 1.1, y: 1.1, z: 0.45 + drop, h: 3.0, r: 9 * u, thread: 0.15, u });
        M.arrow(ctx, [C(1.9, 1.1, 3.4), C(1.9, 1.1, 1.6)], { u, progress: wk.seg(k2, 0.15, 0.45) });
      }
      // 3：手拧紧 ×4
      const k3 = st.p3 ?? 0;
      if (k3 > 0) {
        const C = camOf(ps[2], s, -0.05, 0.2);
        M.block(ctx, C, { x: -1.5, y: -1.5, w: 3, d: 3, h: 0.45, u });
        [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]].forEach(([x, y], i) => M.cylinder(ctx, C, { x, y, z: 0.45, h: 3.0, r: 9 * u, grow: i === 3 ? 1 : wk.seg(k3, 0.75, 1), u }));
        const [hx, hy] = C(1.1, 1.1, 2.4);
        M.hand(ctx, { x: hx + 26 * u, y: hy, size: 46 * u, angle: -0.3 + Math.sin(s.gt * 5) * 0.12 * wk.seg(k3, 0.15, 0.7), alpha: wk.seg(k3, 0, 0.15), u });
        M.twist(ctx, { x: hx, y: hy - 20 * u, r: 48 * u, progress: wk.seg(k3, 0.15, 0.6), u });
        M.count(ctx, '×4', { x: ps[2].x + ps[2].w * 0.86, y: ps[2].y + ps[2].h * 0.82, progress: wk.seg(k3, 0.6, 0.85), u });
      }
      // 4：翻过来，完成
      const k4 = st.p4 ?? 0;
      if (k4 > 0) {
        const C = camOf(ps[3], s, -0.08, 0.08);
        [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]].forEach(([x, y]) => M.cylinder(ctx, C, { x, y, z: -1.6, h: 3.0, r: 9 * u, grow: wk.seg(k4, 0, 0.4), u }));
        M.block(ctx, C, { x: -1.5, y: -1.5, z: 1.4, w: 3, d: 3, h: 0.45, grow: wk.seg(k4, 0.2, 0.6), u });
        M.mark(ctx, { x: ps[3].x + ps[3].w * 0.8, y: ps[3].y + ps[3].h * 0.55, r: 46 * u, ok: true, progress: st.done ?? 0, u });
      }
      ctx.restore();
    },
  };
})();

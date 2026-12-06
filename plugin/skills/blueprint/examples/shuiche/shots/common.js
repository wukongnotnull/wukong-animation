// 全片同一张蓝图：集雨水车的正视图与侧视图。
(function () {
  const B = wk.blueprint, L = wk.line;
  function geo(s) {
    const W = s.W, H = s.H, u = s.u;
    return { cx: 0.36 * W, cy: 0.47 * H, R: 0.3 * H, r: 0.26 * H, hub: 0.045 * H, n: 12, side: { x: 0.68 * W, y: 0.2 * H, w: 0.12 * W, h: 0.56 * H } };
  }
  wk.film = {
    views(s) {
      const g = geo(s);
      return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, wheel: { cx: g.cx, cy: g.cy, zoom: 1.6 }, side: { cx: 0.62 * s.W, cy: 0.5 * s.H, zoom: 1.4 } };
    },
    blend: L.blendView,
    /** st: { frame, center, rim, spokes, buckets, dim, side, callouts, notes, stamp, rot } */
    scene(ctx, s, v, st) {
      const u = s.u, g = geo(s), rot = st.rot ?? 0;
      ctx.save();
      L.view(ctx, s, v);
      B.paper(ctx, s);
      B.frame(ctx, s, { title: '集雨水车 · 正视图 / 侧视图', fields: [['图号', 'WK-073'], ['比例', '1 : 20'], ['设计', '悟空工作室']], progress: st.frame ?? 0 });
      const k = st.center ?? 0;
      B.center(ctx, [[g.cx - g.R * 1.2, g.cy], [g.cx + g.R * 1.2, g.cy]], { u, progress: k });
      B.center(ctx, [[g.cx, g.cy - g.R * 1.2], [g.cx, g.cy + g.R * 1.2]], { u, progress: k });
      B.circle(ctx, g.cx, g.cy, g.R, { u, bold: true, progress: st.rim ?? 0, a0: -Math.PI / 2 + rot });
      B.circle(ctx, g.cx, g.cy, g.r, { u, progress: wk.seg(st.rim ?? 0, 0.3, 1), a0: rot });
      B.circle(ctx, g.cx, g.cy, g.hub, { u, bold: true, progress: wk.seg(st.rim ?? 0, 0.5, 1) });
      B.circle(ctx, g.cx, g.cy, g.hub * 0.4, { u, progress: wk.seg(st.rim ?? 0, 0.6, 1) });
      for (let i = 0; i < g.n; i++) {
        const a = rot + (i / g.n) * Math.PI * 2;
        const kk = wk.stagger(st.spokes ?? 0, i, g.n, 0, 1, 0.6);
        B.thin(ctx, [[g.cx + Math.cos(a) * g.hub, g.cy + Math.sin(a) * g.hub], [g.cx + Math.cos(a) * g.r, g.cy + Math.sin(a) * g.r]], { u, progress: kk });
        const kb = wk.stagger(st.buckets ?? 0, i, g.n, 0, 1, 0.6);
        const b0 = a - 0.1, b1 = a + 0.1;
        const pts = [[g.cx + Math.cos(b0) * g.r, g.cy + Math.sin(b0) * g.r], [g.cx + Math.cos(b0) * g.R * 1.09, g.cy + Math.sin(b0) * g.R * 1.09], [g.cx + Math.cos(b1) * g.R * 1.06, g.cy + Math.sin(b1) * g.R * 1.06], [g.cx + Math.cos(b1) * g.R, g.cy + Math.sin(b1) * g.R]];
        B.outline(ctx, pts, { u, width: 2 * u, progress: kb });
      }
      B.dimension(ctx, [g.cx - g.R, g.cy + g.R * 1.28], [g.cx + g.R, g.cy + g.R * 1.28], { u, offset: 0, text: 'Ø 3200', progress: st.dim ?? 0 });
      B.dimension(ctx, [g.cx + g.R * 1.25, g.cy], [g.cx + g.R * 1.25, g.cy - g.hub], { u, offset: -30 * u, text: 'R 140', progress: wk.seg(st.dim ?? 0, 0.3, 1) });
      const sd = g.side, ks = st.side ?? 0;
      B.outline(ctx, [[sd.x, sd.y + sd.h * 0.05], [sd.x, sd.y + sd.h * 0.95]], { u, progress: ks });
      B.outline(ctx, [[sd.x + sd.w, sd.y + sd.h * 0.05], [sd.x + sd.w, sd.y + sd.h * 0.95]], { u, progress: ks });
      L.rect(ctx, sd.x - 0.02 * s.W, sd.y + sd.h * 0.42, sd.w + 0.04 * s.W, sd.h * 0.16, { color: B.palette.line, width: 1.4 * u, progress: wk.seg(ks, 0.3, 0.8) });
      B.center(ctx, [[sd.x - 0.05 * s.W, sd.y + sd.h * 0.5], [sd.x + sd.w + 0.05 * s.W, sd.y + sd.h * 0.5]], { u, progress: wk.seg(ks, 0.2, 0.9) });
      L.hatch(ctx, [[sd.x - 0.02 * s.W, sd.y + sd.h * 0.92], [sd.x + sd.w + 0.02 * s.W, sd.y + sd.h * 0.92], [sd.x + sd.w + 0.02 * s.W, sd.y + sd.h], [sd.x - 0.02 * s.W, sd.y + sd.h]], { spacing: 10 * u, color: B.palette.faint, width: 1 * u, progress: wk.seg(ks, 0.6, 1) });
      B.dimension(ctx, [sd.x, sd.y], [sd.x + sd.w, sd.y], { u, offset: -10 * u, text: '600', progress: wk.seg(ks, 0.7, 1) });
      const kc = st.callouts ?? 0;
      B.callout(ctx, [g.cx + Math.cos(-0.9) * g.R, g.cy + Math.sin(-0.9) * g.R], [g.cx + g.R * 0.95, g.cy - g.R * 1.08], { u, num: 1, text: '轮缘', progress: wk.stagger(kc, 0, 4, 0, 1, 0.5) });
      B.callout(ctx, [g.cx + Math.cos(0.3) * g.R * 1.05, g.cy + Math.sin(0.3) * g.R * 1.05], [g.cx + g.R * 1.45, g.cy + g.R * 0.62], { u, num: 2, text: '集水斗 ×12', progress: wk.stagger(kc, 1, 4, 0, 1, 0.5) });
      B.callout(ctx, [g.cx - g.hub * 0.7, g.cy - g.hub * 0.7], [g.cx - g.R * 1.05, g.cy - g.R * 0.9], { u, num: 3, text: '轴承座', progress: wk.stagger(kc, 2, 4, 0, 1, 0.5) });
      B.callout(ctx, [sd.x + sd.w, sd.y + sd.h * 0.5], [sd.x + sd.w + 0.06 * s.W, sd.y + sd.h * 0.25], { u, num: 4, text: '主轴', progress: wk.stagger(kc, 3, 4, 0, 1, 0.5) });
      B.note(ctx, '注：雨水落入集水斗，重力带动水车转动，经主轴输出', { x: 0.08 * s.W, y: 0.9 * s.H, size: 22 * u, progress: st.notes ?? 0 });
      B.stamp(ctx, { x: 0.86 * s.W, y: 0.16 * s.H, text: '已 核 准', size: 30 * u, progress: st.stamp ?? 0, u });
      ctx.restore();
    },
  };
})();

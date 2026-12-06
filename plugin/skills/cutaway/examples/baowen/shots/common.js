// 全片同一张剖面图：保温杯，左半外观、右半剖开。
(function () {
  const K = wk.cutaway, L = wk.line, P = wk.cutaway.palette;
  function geo(s) {
    const u = s.u, cx = 0.36 * s.W, R = 200 * u, top = 0.32 * s.H, bot = 0.93 * s.H, t1 = 8 * u, gap = 22 * u, t2 = 8 * u;
    const body = (r, y0, y1, rb) => [[cx - r, y0], [cx + r, y0], [cx + r, y1 - rb], [cx + r - rb * 0.3, y1 - rb * 0.3], [cx + r - rb, y1], [cx - r + rb, y1], [cx - r + rb * 0.3, y1 - rb * 0.3], [cx - r, y1 - rb]];
    return {
      u, cx, R, top, bot, t1, gap, t2,
      outer: body(R, top, bot, 40 * u),
      lid: [[cx - R - 10 * u, top - 80 * u], [cx + R + 10 * u, top - 80 * u], [cx + R + 10 * u, top - 4 * u], [cx - R - 10 * u, top - 4 * u]],
      // 右半剖面的几条壁（外壁、内壁）与真空层
      wallOut: [[cx + R - t1, top], [cx + R, top], [cx + R, bot - 40 * u], [cx + R - 40 * u, bot], [cx, bot], [cx, bot - t1], [cx + R - 42 * u, bot - t1], [cx + R - t1, bot - 42 * u]],
      wallIn: [[cx + R - t1 - gap - t2, top], [cx + R - t1 - gap, top], [cx + R - t1 - gap, bot - 40 * u - gap], [cx + R - 40 * u - gap, bot - t1 - gap], [cx, bot - t1 - gap], [cx, bot - t1 - gap - t2], [cx + R - 42 * u - gap, bot - t1 - gap - t2], [cx + R - t1 - gap - t2, bot - 42 * u - gap]],
      vacuum: [[cx + R - t1 - gap, top + 4 * u], [cx + R - t1, top + 4 * u], [cx + R - t1, bot - 42 * u], [cx + R - 42 * u, bot - t1], [cx, bot - t1], [cx, bot - t1 - gap], [cx + R - 40 * u - gap, bot - t1 - gap], [cx + R - t1 - gap, bot - 40 * u - gap]],
      liquid: [[cx, top + 70 * u], [cx + R - t1 - gap - t2, top + 70 * u], [cx + R - t1 - gap - t2, bot - 42 * u - gap], [cx + R - 42 * u - gap, bot - t1 - gap - t2], [cx, bot - t1 - gap - t2]],
      seal: [[cx + R - t1 - gap - t2 - 4 * u, top - 18 * u], [cx + R - 4 * u, top - 18 * u], [cx + R - 4 * u, top - 4 * u], [cx + R - t1 - gap - t2 - 4 * u, top - 4 * u]],
    };
  }
  wk.film = {
    views(s) {
      const g = geo(s);
      return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, wall: { cx: g.cx + g.R * 0.6, cy: 0.55 * s.H, zoom: 1.8 }, mid: { cx: g.cx + g.R * 0.3, cy: 0.55 * s.H, zoom: 1.35 } };
    },
    blend: L.blendView,
    /** st: { draw, cut, hatch, flow, callouts, title, text } */
    scene(ctx, s, v, st) {
      const g = geo(s), u = s.u;
      K.bg(ctx, s);
      ctx.save();
      L.view(ctx, s, v);
      const d = st.draw ?? 0;
      if (d > 0) {
        K.fill(ctx, g.outer, { alpha: wk.seg(d, 0.4, 1) });
        K.shadeSide(ctx, g.outer, g.cx - g.R * 0.2, g.cx + g.R, { alpha: 0.12 * wk.seg(d, 0.5, 1) });
        K.fill(ctx, g.lid, { color: P.shade, alpha: wk.seg(d, 0.4, 1) });
      }
      K.cut(ctx, { x: g.cx, y: g.top - 90 * u, w: g.R + 20 * u, h: g.bot - g.top + 100 * u, progress: st.cut ?? 0 }, (c) => {
        K.fill(c, [[g.cx, g.top - 90 * u], [g.cx + g.R + 20 * u, g.top - 90 * u], [g.cx + g.R + 20 * u, g.bot + 10 * u], [g.cx, g.bot + 10 * u]], { color: P.bg });
        K.fill(c, g.liquid, { color: P.liquid, alpha: 0.8 });
        K.inner(c, [[g.cx, g.top + 70 * u], [g.cx + g.R - 28 * u, g.top + 70 * u]], { u, progress: 1 });
        K.fill(c, g.vacuum, { color: '#FFFFFF' });
        c.save(); c.fillStyle = P.soft;
        for (let y = g.top + 20 * u; y < g.bot - 50 * u; y += 14 * u) { c.beginPath(); c.arc(g.cx + g.R - g.t1 - g.gap / 2, y, 1.4 * u, 0, Math.PI * 2); c.fill(); }
        c.restore();
        K.section(c, g.wallOut, { u, progress: st.hatch ?? 0 });
        K.section(c, g.wallIn, { u, progress: st.hatch ?? 0 });
        K.section(c, [[g.cx, g.top - 80 * u], [g.cx + g.R + 10 * u, g.top - 80 * u], [g.cx + g.R + 10 * u, g.top - 50 * u], [g.cx, g.top - 50 * u]], { u, progress: st.hatch ?? 0, angle: -Math.PI / 4 });
        K.fill(c, g.seal, { color: '#4A4A4A' });
      });
      K.outline(ctx, g.outer, { u, closed: true, progress: d });
      K.outline(ctx, g.lid, { u, closed: true, progress: wk.seg(d, 0.2, 1) });
      K.inner(ctx, [[g.cx, g.top - 90 * u], [g.cx, g.bot + 14 * u]], { u, dash: [10 * u, 6 * u], progress: st.cut ?? 0, color: P.soft });
      const kf = st.flow ?? 0;
      if (kf > 0) {
        const t = s.gt;
        for (let i = 0; i < 4; i++) {
          const y = g.top + 130 * u + i * 90 * u, xin = g.cx + 30 * u, xw = g.cx + g.R - g.t1 - g.gap - g.t2;
          K.flow(ctx, [[xin, y], [xw - 4 * u, y], [xw - 4 * u, y + 30 * u], [xin, y + 30 * u]], { color: P.hot, t: t + i * 0.3, speed: 80, size: 13, gap: 44, u, alpha: kf });
        }
        K.flow(ctx, [[g.cx + g.R + 140 * u, g.top + 100 * u], [g.cx + g.R + 30 * u, g.top + 100 * u]], { color: P.cold, t, speed: 50, size: 13, gap: 44, u, alpha: kf });
        K.flow(ctx, [[g.cx + g.R + 140 * u, g.bot - 120 * u], [g.cx + g.R + 30 * u, g.bot - 120 * u]], { color: P.cold, t: t + 0.5, speed: 50, size: 13, gap: 44, u, alpha: kf });
      }
      const kc = st.callouts ?? 0;
      K.callout(ctx, [g.cx + g.R - g.t1 / 2, g.top + 200 * u], [g.cx + g.R + 230 * u, g.top + 160 * u], { u, text: '外壁 不锈钢', progress: wk.stagger(kc, 0, 4, 0, 1, 0.5) });
      K.callout(ctx, [g.cx + g.R - g.t1 - g.gap / 2, g.top + 300 * u], [g.cx + g.R + 230 * u, g.top + 260 * u], { u, text: '真空层：热传不过去', progress: wk.stagger(kc, 1, 4, 0, 1, 0.5) });
      K.callout(ctx, [g.cx + g.R - g.t1 - g.gap - g.t2 / 2, g.top + 400 * u], [g.cx + g.R + 230 * u, g.top + 360 * u], { u, text: '内壁 不锈钢', progress: wk.stagger(kc, 2, 4, 0, 1, 0.5) });
      K.callout(ctx, [g.cx + g.R - 30 * u, g.top - 12 * u], [g.cx + g.R + 230 * u, g.top - 60 * u], { u, text: '硅胶密封圈', progress: wk.stagger(kc, 3, 4, 0, 1, 0.5) });
      ctx.restore();
      K.title(ctx, '保温杯为什么保温', { x: 0.06 * s.W, y: 0.1 * s.H, size: 56 * u, progress: st.title ?? 0 });
      K.text(ctx, '热靠"接触"和"流动"传递，真空里两样都没有。', { x: 0.06 * s.W, y: 0.17 * s.H, size: 26 * u, color: P.soft, progress: st.text ?? 0 });
    },
  };
})();

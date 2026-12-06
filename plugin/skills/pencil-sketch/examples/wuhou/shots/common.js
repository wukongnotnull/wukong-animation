// 全片同一页速写：静物几何与"画到哪一步"。
(function () {
  const Pn = wk.pencil, D = wk.dry;
  function objects(s) {
    const W = s.W, H = s.H, u = s.u;
    return {
      teapot: Pn.teapot({ x: 0.43 * W, y: 0.5 * H, R: 215 * u }),
      cup: Pn.cup({ x: 0.72 * W, y: 0.6 * H, R: 100 * u }),
      apple: Pn.apple({ x: 0.2 * W, y: 0.68 * H, R: 92 * u }),
      table: [[0.06 * W, 0.78 * H], [0.5 * W, 0.777 * H], [0.94 * W, 0.783 * H]],
      wall: [[0.06 * W, 0.08 * H], [0.94 * W, 0.08 * H], [0.94 * W, 0.78 * H], [0.06 * W, 0.78 * H]],
    };
  }
  const ORDER = ['teapot', 'cup', 'apple'];
  wk.film = {
    views(s) {
      return {
        full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 },
        teapot: { cx: 0.46 * s.W, cy: 0.5 * s.H, zoom: 1.7 },
        cup: { cx: 0.64 * s.W, cy: 0.6 * s.H, zoom: 1.5 },
      };
    },
    blend: D.blendView,
    /** st: { guide, contour, shade: {teapot, cup, apple}, shadow: {…}, wall, erase } */
    scene(ctx, s, v, st) {
      const O = objects(s), u = s.u, view = D.view(s, v);
      Pn.paper(ctx, s);
      Pn.graphite(ctx, s, { view }, (g) => {
        // 背景：墙面一层很稀的排线
        if (st.wall > 0) D.hatch(g, O.wall, { angle: 1.1, spacing: 14 * u, width: 1 * u, color: Pn.palette.hb, alpha: 0.35, progress: st.wall, seed: 31 });
        ORDER.forEach((k, i) => {
          const ob = O[k];
          ob.guides.forEach((p, j) => Pn.guide(g, p, { u, progress: wk.stagger(st.guide, i * 3 + j, 9, 0, 1, 0.5), seed: 10 + i * 5 + j }));
        });
        Pn.guide(g, O.table, { u, progress: st.guide, seed: 2 });
        ORDER.forEach((k, i) => {
          const ob = O[k];
          const shadow = st.shadow?.[k] ?? 0;
          if (shadow > 0) Pn.castShadow(g, ob.shadow, { u, progress: shadow, seed: 40 + i });
          const shade = st.shade?.[k] ?? 0;
          if (shade > 0 && ob.mid) Pn.halftone(g, ob.mid, { u, progress: wk.seg(shade, 0, 0.6), seed: 70 + i });
          if (shade > 0) Pn.shade(g, ob.shade, { u, progress: wk.seg(shade, 0.3, 1), cross: 0.7, seed: 50 + i });
          if (shade > 0 && ob.spout) Pn.shade(g, ob.spout, { u, progress: wk.seg(shade, 0.5, 1), angle: 0.3, seed: 80 });
          if (ob.inner && shade > 0) Pn.shade(g, ob.inner, { u, progress: shade, angle: 0.2, spacing: 6 * u, seed: 60 });
          ob.contours.forEach((p, j) => Pn.contour(g, p, { u, progress: wk.stagger(st.contour, j, ob.contours.length, i / 3, (i + 1.6) / 3, 0.4), seed: 100 + i * 20 + j, weight: j === 0 ? 1.15 : 1 }));
        });
        Pn.contour(g, O.table, { u, progress: wk.seg(st.contour, 0.7, 1), seed: 3, weight: 0.8 });
      });
      if (st.erase > 0) {
        ctx.save();
        view(ctx);
        Pn.erase(ctx, O.teapot.highlight, { width: 10 * u, progress: st.erase, u });
        ctx.restore();
      }
    },
  };
})();

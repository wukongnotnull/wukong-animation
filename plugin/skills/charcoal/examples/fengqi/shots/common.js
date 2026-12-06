// 全片同一幅炭笔画：山坡、老树、风云、飞鸦；云和鸦用全片时间运动。
(function () {
  const K = wk.charcoal, D = wk.dry;
  function parts(s) {
    const W = s.W, H = s.H, u = s.u;
    return {
      hill: K.hill({ x0: -0.02 * W, x1: 1.02 * W, y: 0.74 * H, amp: 0.13 * H, H: H * 1.02 }),
      tree: K.tree({ x: 0.6 * W, y: 0.665 * H, h: 0.78 * H, lean: 0.35, u, seed: 9 }),
    };
  }
  wk.film = {
    views(s) {
      return {
        full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 },
        trunk: { cx: 0.6 * s.W, cy: 0.5 * s.H, zoom: 2.0 },
        sky: { cx: 0.46 * s.W, cy: 0.33 * s.H, zoom: 1.5 },
      };
    },
    blend: D.blendView,
    /** st: { ridge, hill, tree, trunk, clouds, light, crows } */
    scene(ctx, s, v, st) {
      const { hill, tree } = parts(s), u = s.u, gt = s.gt, view = D.view(s, v);
      const sky = K.clouds({ x0: -0.15 * s.W, x1: 1.0 * s.W, y: 0.2 * s.H, h: 0.22 * s.H, drift: 14 * u * gt });
      K.paper(ctx, s);
      K.char(ctx, s, { view }, (g) => {
        if (st.clouds > 0) sky.blobs.forEach((b, i) => K.mass(g, b, { u, progress: wk.stagger(st.clouds, i, sky.blobs.length, 0, 1, 0.6), alpha: 0.72, blur: 34, angle: 0.2, seed: 20 + i }));
        if (st.hill > 0) K.mass(g, hill.body, { u, progress: st.hill, alpha: 0.85, angle: 1.2, seed: 2 });
        K.gesture(g, hill.ridge, { width: 9 * u, progress: st.ridge, seed: 5 });
        if (st.trunk > 0) K.mass(g, tree.trunk, { u, progress: st.trunk, alpha: 0.9, blur: 6, angle: 1.4, seed: 7 });
        tree.strokes.forEach((b, i) => K.gesture(g, b.pts, { width: Math.max(2.5 * u, b.width), progress: wk.stagger(st.tree, i, tree.strokes.length, 0, 1, 0.92), seed: 30 + i }));
        if (st.crows > 0) for (let i = 0; i < 3; i++) {
          const x = ((0.1 + i * 0.12 + 0.025 * gt) % 1.2 - 0.1) * s.W, y = (0.14 + 0.05 * i) * s.H + Math.sin(gt * 0.8 + i) * 10 * u;
          g.save(); g.globalAlpha = st.crows; K.crow(g, x, y, (22 - i * 4) * u, gt * 2.2 + i * 0.3, u); g.restore();
        }
      });
      if (st.light > 0) K.chalk(ctx, s, { view }, (g) => {
        sky.edges.forEach((e, i) => {
          const k = wk.stagger(st.light, i, sky.edges.length, 0, 1, 0.6);
          K.glow(g, [...e, ...e.slice().reverse().map(([x, y]) => [x, y + 26 * u])], { u, progress: k, alpha: 0.4 });
          K.light(g, e, { width: 14 * u, alpha: 0.55, progress: k, seed: 50 + i });
        });
        K.light(g, tree.main.slice(0, 5).map(([x, y]) => [x - 14 * u, y]), { width: 8 * u, progress: st.light, seed: 60 });
        K.light(g, hill.ridge.slice(2, 10), { width: 5 * u, progress: st.light, alpha: 0.6, seed: 61 });
      });
    },
  };
})();

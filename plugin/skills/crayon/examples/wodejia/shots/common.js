// 全片同一张图画纸：各样东西的位置与"画到哪一步"。
(function () {
  const K = wk.crayon, D = wk.dry, P = wk.crayon.palette;
  function parts(s) {
    const W = s.W, H = s.H, u = s.u;
    return {
      ground: K.ground({ x0: 0, x1: W, y: 0.8 * H, H, u }),
      sun: K.sun({ x: 0.86 * W, y: 0.19 * H, r: 72 * u, u }),
      house: K.house({ x: 0.34 * W, y: 0.82 * H, w: 340 * u, h: 270 * u, u }),
      tree: K.tree({ x: 0.15 * W, y: 0.83 * H, h: 470 * u, u }),
      family: [
        K.person({ x: 0.66 * W, y: 0.86 * H, h: 250 * u, color: P.blue, hair: P.black, u, seed: 120 }),
        K.person({ x: 0.75 * W, y: 0.86 * H, h: 230 * u, color: P.pink, hair: P.brown, u, seed: 140 }),
        K.person({ x: 0.83 * W, y: 0.87 * H, h: 160 * u, color: P.orange, hair: P.black, wave: s.gt * 5, u, seed: 160 }),
      ],
      rainbow: K.rainbow({ x: 0.53 * W, y: 0.5 * H, r: 300 * u, u }),
      flowers: [0.06, 0.29, 0.47, 0.58, 0.92].map((fx, i) => K.flower({ x: fx * W, y: 0.96 * H, h: 110 * u, color: [P.red, P.purple, P.pink, P.yellow, P.red][i], u, seed: 90 + i })),
    };
  }
  wk.film = {
    views(s) {
      return {
        full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 },
        house: { cx: 0.43 * s.W, cy: 0.62 * s.H, zoom: 1.9 },
        family: { cx: 0.74 * s.W, cy: 0.68 * s.H, zoom: 1.6 },
      };
    },
    blend: D.blendView,
    /** st: { ground, sun, houseLine, houseFill, family, tree, rainbow, flowers, title } */
    scene(ctx, s, v, st) {
      const O = parts(s), u = s.u, view = D.view(s, v);
      K.paper(ctx, s);
      K.wax(ctx, s, { view }, (g) => {
        if (st.rainbow > 0) O.rainbow(g, st.rainbow);
        if (st.ground > 0) O.ground(g, st.ground);
        if (st.sun > 0) O.sun(g, st.sun);
        if (st.tree > 0) O.tree(g, st.tree);
        if (st.houseFill > 0) O.house.fill(g, st.houseFill);
        if (st.houseLine > 0) O.house.outline(g, st.houseLine);
        O.family.forEach((p, i) => { const k = wk.stagger(st.family ?? 0, i, 3, 0, 1, 0.5); if (k > 0) p(g, k); });
        if (st.flowers > 0) O.flowers.forEach((f, i) => f(g, wk.stagger(st.flowers, i, O.flowers.length, 0, 1, 0.6)));
        if (st.title > 0) K.title(g, '我的家', { x: 0.2 * s.W, y: 0.21 * s.H, size: 150 * u, progress: st.title });
      });
    },
  };
})();

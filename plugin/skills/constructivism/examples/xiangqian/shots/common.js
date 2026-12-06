// 全片同一张海报：对角线构图（左下到右上，角度 -25°）。
(function () {
  const C = wk.constructivism, V = wk.vg, P = wk.constructivism.palette;
  const A = -0.44;
  wk.film = {
    A,
    views(s) { return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, word: { cx: 0.42 * s.W, cy: 0.5 * s.H, zoom: 1.5 }, ring: { cx: 0.62 * s.W, cy: 0.42 * s.H, zoom: 1.3 } }; },
    /** st: { wedge, bars, word, rings, arrows, factory, slogan } */
    scene(ctx, s, v, st) {
      const u = s.u, W = s.W, H = s.H;
      ctx.save();
      V.view(ctx, s, v);
      C.paper(ctx, s);
      C.wedge(ctx, -0.05 * W, 1.05 * H, A, 1.3 * W, 0.55 * H, P.red, st.wedge ?? 0);
      C.bar(ctx, 0.5 * W, 0.22 * H, A, 1.1 * W, 34 * u, P.black, wk.seg(st.bars ?? 0, 0, 0.7));
      C.bar(ctx, 0.62 * W, 0.86 * H, A, 0.9 * W, 18 * u, P.black, wk.seg(st.bars ?? 0, 0.3, 1));
      C.factory(ctx, 0.05 * W, 0.98 * H, 0.32 * W, 0.42 * H, P.black, st.factory ?? 0);
      C.rings(ctx, 0.74 * W, 0.38 * H, 0.17 * H, s.gt * 0.6, P.black, st.rings ?? 0);
      for (let i = 0; i < 4; i++) C.arrow(ctx, 0.74 * W, 0.38 * H, A + (i - 1.5) * 0.35, 0.36 * H, 14 * u, i === 1 ? P.red : P.black, wk.stagger(st.arrows ?? 0, i, 4, 0, 1, 0.5));
      C.slant(ctx, '向前', { x: 0.2 * W, y: 0.64 * H, size: 260 * u, angle: A, k: st.word ?? 0, color: P.black, tracking: 0.05 });
      C.slant(ctx, '一起建造明天', { x: 0.5 * W, y: 0.95 * H, size: 64 * u, angle: A, k: st.slogan ?? 0, color: P.cream, bg: P.black });
      ctx.restore();
    },
  };
})();

// 全片同一桌彩纸：周围一圈小图形，中间是变形块与标题。
(function () {
  const M = wk.memphis, V = wk.vg, P = wk.memphis.palette;
  function pieces(s) {
    const W = s.W, H = s.H, u = s.u;
    return [
      { kind: 'circle', x: 0.12 * W, y: 0.2 * H, size: 168 * u, color: P.pink, pattern: 'dots' },
      { kind: 'tri', x: 0.86 * W, y: 0.18 * H, size: 182 * u, color: P.yellow, rot: 0.3 },
      { kind: 'half', x: 0.9 * W, y: 0.8 * H, size: 210 * u, color: P.mint, rot: -0.5, pattern: 'stripes' },
      { kind: 'ring', x: 0.1 * W, y: 0.78 * H, size: 196 * u, color: P.blue },
      { kind: 'square', x: 0.3 * W, y: 0.88 * H, size: 98 * u, color: P.purple, rot: 0.4 },
      { kind: 'star', x: 0.7 * W, y: 0.9 * H, size: 125 * u, color: P.coral, rot: 0.2 },
      { kind: 'circle', x: 0.66 * W, y: 0.1 * H, size: 70 * u, color: P.mint },
      { kind: 'tri', x: 0.24 * W, y: 0.1 * H, size: 84 * u, color: P.coral, rot: -0.6 },
    ];
  }
  wk.film = {
    views(s) { return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, morph: { cx: 0.5 * s.W, cy: 0.5 * s.H, zoom: 1.6 } }; },
    /** st: { pop, squig, morph, title, dance, info } */
    scene(ctx, s, v, st) {
      const u = s.u, W = s.W, H = s.H, t = s.gt, d = st.dance ?? 0;
      ctx.save();
      V.view(ctx, s, v);
      M.bg(ctx, s);
      M.squiggle(ctx, 0.18 * W, 0.42 * H, 0.22 * W, 18 * u, t * 3, P.ink, 7 * u, st.squig ?? 0);
      M.squiggle(ctx, 0.62 * W, 0.62 * H, 0.22 * W, 18 * u, t * 3 + 1, P.blue, 9 * u, st.squig ?? 0);
      M.zigzag(ctx, 0.4 * W, 0.16 * H, 0.18 * W, 12 * u, 6, P.pink, 8 * u, st.squig ?? 0);
      pieces(s).forEach((p, i) => M.piece(ctx, s, { ...p, y: p.y + Math.sin(t * 6 + i) * 10 * u * d, rot: (p.rot ?? 0) + Math.sin(t * 4 + i) * 0.15 * d, pop: wk.stagger(st.pop ?? 0, i, 8, 0, 1, 0.6) }));
      if ((st.morph ?? -1) >= 0) {
        const c = [0.5 * W, 0.52 * H], R = 150 * u;
        M.morphing(ctx, s, [V.circlePts(...c, R), V.star(...c, R * 1.15, 5, 0.5), V.ngon(...c, R * 1.1, 3), V.ngon(...c, R, 4, Math.PI / 4)], st.morph, [P.yellow, P.pink, P.mint, P.blue][Math.min(3, Math.round(st.morph))]);
      }
      if ((st.title ?? 0) > 0) M.title(ctx, s, '周末派对', { x: W / 2, y: 0.33 * H, size: 190 * u, k: st.title, t });
      if ((st.info ?? 0) > 0) V.line(ctx, 'SAT · 8 PM · 屋顶花园', { x: W / 2, y: 0.84 * H, size: 52 * u, family: 'Inter', weight: '800', align: 'center', color: P.ink, rise: st.info });
      ctx.restore();
    },
  };
})();

// 全片同一块黑板：板书各部分的位置与"写到哪一步"。
(function () {
  const K = wk.chalk, D = wk.dry, P = wk.chalk.palette;
  function molecules(s) {
    const r = wk.rng(17), pts = [];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) pts.push([(0.46 + i * 0.045 + r.range(-0.012, 0.012)) * s.W, (0.39 + j * 0.07 + r.range(-0.015, 0.015)) * s.H]);
    return pts;
  }
  wk.film = {
    views(s) {
      return {
        full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 },
        air: { cx: 0.56 * s.W, cy: 0.5 * s.H, zoom: 1.9 },
        eye: { cx: 0.6 * s.W, cy: 0.66 * s.H, zoom: 1.5 },
      };
    },
    blend: D.blendView,
    /** st: { title, sun, white, air, scatter, red, eye, toEye, labels, end } */
    scene(ctx, s, v, st) {
      const u = s.u, W = s.W, H = s.H, view = D.view(s, v);
      ctx.save();
      view(ctx);
      K.board(ctx, s);
      ctx.restore();
      K.draw(ctx, s, { view }, (g) => {
        const tw = K.write(g, '天空为什么是蓝的？', { x: 0.07 * W, y: 0.17 * H, size: 92 * u, color: P.yellow, progress: st.title });
        if (st.title >= 1) K.underline(g, 0.07 * W, 0.07 * W + tw, 0.19 * H, { width: 5 * u, color: P.yellow, progress: st.underline ?? 1, u, seed: 3 });
        if (st.sun > 0) K.sun(g, { x: 0.15 * W, y: 0.5 * H, r: 52 * u, progress: st.sun, u });
        if (st.white > 0) {
          K.arrow(g, [[0.22 * W, 0.5 * H], [0.33 * W, 0.495 * H], [0.43 * W, 0.5 * H]], { width: 6 * u, progress: st.white, seed: 5 });
          K.write(g, '白光', { x: 0.3 * W, y: 0.46 * H, size: 54 * u, progress: wk.seg(st.white, 0.6, 1) });
        }
        const mol = molecules(s);
        if (st.air > 0) {
          K.dots(g, mol, { r: 6 * u, progress: st.air });
          K.write(g, '空气分子', { x: 0.55 * W, y: 0.31 * H, size: 50 * u, align: 'center', progress: wk.seg(st.air, 0.5, 1) });
        }
        if (st.scatter > 0) [6, 8, 11, 13].forEach((m, j) => {
          const [x, y] = mol[m];
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2 + j, L = 62 * u;
            K.arrow(g, [[x + Math.cos(a) * 12 * u, y + Math.sin(a) * 12 * u], [x + Math.cos(a) * L, y + Math.sin(a) * L]], { width: 3.5 * u, color: P.blue, head: 13 * u, progress: wk.stagger(st.scatter, j * 5 + i, 20, 0, 1, 0.75), seed: 60 + j * 5 + i });
          }
        });
        if (st.red > 0) {
          K.arrow(g, [[0.66 * W, 0.5 * H], [0.78 * W, 0.505 * H], [0.9 * W, 0.5 * H]], { width: 5 * u, color: P.pink, progress: st.red, seed: 7 });
          K.write(g, '红光 直穿过去', { x: 0.78 * W, y: 0.46 * H, size: 48 * u, align: 'center', color: P.pink, progress: wk.seg(st.red, 0.5, 1) });
        }
        if (st.eye > 0) K.eye(g, { x: 0.6 * W, y: 0.82 * H, r: 46 * u, progress: st.eye, u });
        if (st.toEye > 0) [[0.5, 0.66], [0.57, 0.67], [0.66, 0.66]].forEach(([x, y], i) => K.arrow(g, [[x * W, y * H], [wk.lerp(x, 0.6, 0.6) * W, 0.77 * H]], { width: 4 * u, color: P.blue, progress: wk.stagger(st.toEye, i, 3, 0, 1, 0.5), seed: 80 + i }));
        if (st.toEye > 0) K.write(g, '蓝光被散得到处都是', { x: 0.67 * W, y: 0.84 * H, size: 46 * u, color: P.blue, progress: wk.seg(st.toEye, 0.6, 1) });
        if (st.end > 0) {
          K.write(g, '波长越短 散射越强', { x: 0.08 * W, y: 0.8 * H, size: 64 * u, color: P.yellow, progress: wk.seg(st.end, 0, 0.7) });
          K.circle(g, 0.23 * W, 0.78 * H, 0.18 * W, 0.07 * H, { width: 5 * u, color: P.pink, progress: wk.seg(st.end, 0.7, 1), seed: 9 });
        }
      });
    },
  };
})();

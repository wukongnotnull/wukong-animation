// 全片同一页小志：粉、蓝、黄三版叠印。
(function () {
  const R = wk.riso, P = wk.riso.palette;
  wk.film = {
    views(s) { return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, leaf: { cx: 0.62 * s.W, cy: 0.42 * s.H, zoom: 1.6 }, text: { cx: 0.4 * s.W, cy: 0.5 * s.H, zoom: 1.25 } }; },
    blend(a, b, k) { return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) }; },
    /** st: { feed, pink, blue, yellow } */
    scene(ctx, s, v, st) {
      const u = s.u, W = s.W, H = s.H;
      ctx.fillStyle = '#3A3F47';
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(W / 2, H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy);
      R.feed(s, st.feed ?? 1)(ctx);
      R.paper(ctx, s);
      R.ink(ctx, s, (g) => {
        g.beginPath(); g.arc(0.62 * W, 0.42 * H, 0.3 * H, 0, Math.PI * 2); g.globalAlpha = 0.45; g.fill(); g.globalAlpha = 1;
        g.beginPath(); g.moveTo(0.53 * W, 0.68 * H); g.lineTo(0.71 * W, 0.68 * H); g.lineTo(0.68 * W, 0.92 * H); g.lineTo(0.56 * W, 0.92 * H); g.closePath(); g.fill();
        R.text(g, 'NO.3', { x: 0.08 * W, y: 0.82 * H, size: 120 * u, family: 'Inter' });
      }, { color: P.pink, progress: st.pink ?? 0, seed: 1 });
      R.ink(ctx, s, (g) => {
        R.leaf(g, 0.6 * W, 0.4 * H, 0.17 * H, -0.5);
        R.leaf(g, 0.7 * W, 0.36 * H, 0.14 * H, 0.6);
        R.leaf(g, 0.55 * W, 0.56 * H, 0.11 * H, -1.2);
        g.lineWidth = 10 * u;
        for (const [x, y] of [[0.6, 0.55], [0.68, 0.48], [0.58, 0.62]]) { g.beginPath(); g.moveTo(0.62 * W, 0.7 * H); g.quadraticCurveTo(0.62 * W, y * H + 0.05 * H, x * W, y * H); g.stroke(); }
        R.text(g, '植物图鉴', { x: 0.08 * W, y: 0.3 * H, size: 130 * u });
        R.text(g, '龟背竹 · 喜欢散射光，不喜欢暴晒', { x: 0.08 * W, y: 0.42 * H, size: 40 * u, weight: '700' });
      }, { color: P.blue, progress: st.blue ?? 0, offset: [4, -3], seed: 2 });
      R.ink(ctx, s, (g) => {
        R.gradientDots(g, { x: 0, y: 0, w: W, h: 0.5 * H, step: 16 * u, d0: 0.7, d1: 0 });
      }, { color: P.yellow, progress: st.yellow ?? 0, offset: [-3, 2], seed: 3, alpha: 0.85 });
      ctx.restore();
    },
  };
})();

// 全片同一幅点彩：午后花园。区域图与每个区域的点色表。
(function () {
  const K = wk.dots, P = wk.dots.palette;
  const R = { sky: 0, far: 1, lawn: 2, path: 3, crown: 4, trunk: 5, red: 6, yellow: 7, bench: 8, title: 9, sun: 10 };
  const sets = {
    [R.sky]: [P.sky, P.sky, P.blue, P.white, P.rose, P.violet],
    [R.sun]: [P.yellow, P.white, P.yellow, P.orange],
    [R.far]: [P.teal, P.green, P.blue, P.violet, P.green],
    [R.lawn]: [P.green, P.lime, P.lime, P.yellow, P.teal, P.green],
    [R.path]: [P.orange, P.yellow, P.rose, P.brown, P.yellow],
    [R.crown]: [P.green, P.teal, P.lime, P.blue, P.green, P.yellow],
    [R.trunk]: [P.brown, P.violet, P.navy, P.brown],
    [R.red]: [P.red, P.red, P.magenta, P.orange, P.green],
    [R.yellow]: [P.yellow, P.yellow, P.orange, P.white, P.lime],
    [R.bench]: [P.brown, P.orange, P.red, P.navy],
    [R.title]: [P.navy, P.blue, P.violet, P.navy],
  };
  function paint(g, W, H) {
    const f = (id, draw) => { g.fillStyle = K.region(id); g.beginPath(); draw(); g.fill(); };
    f(R.sun, () => g.arc(0.78 * W, 0.17 * H, 0.06 * H, 0, Math.PI * 2));
    f(R.far, () => { g.moveTo(0, 0.5 * H); for (let i = 0; i <= 20; i++) g.lineTo((i / 20) * W, (0.36 + 0.04 * Math.sin(i * 1.7) + 0.02 * Math.sin(i * 4.1)) * H); g.lineTo(W, 0.5 * H); });
    f(R.lawn, () => g.rect(0, 0.5 * H, W, 0.5 * H));
    f(R.path, () => { g.moveTo(0.5 * W, 0.5 * H); g.quadraticCurveTo(0.44 * W, 0.72 * H, 0.36 * W, H); g.lineTo(0.62 * W, H); g.quadraticCurveTo(0.56 * W, 0.72 * H, 0.54 * W, 0.5 * H); });
    f(R.trunk, () => g.rect(0.22 * W, 0.42 * H, 0.03 * W, 0.3 * H));
    f(R.crown, () => { g.ellipse(0.235 * W, 0.34 * H, 0.15 * W, 0.17 * H, 0, 0, Math.PI * 2); });
    f(R.red, () => g.ellipse(0.8 * W, 0.8 * H, 0.14 * W, 0.08 * H, 0, 0, Math.PI * 2));
    f(R.yellow, () => g.ellipse(0.68 * W, 0.66 * H, 0.09 * W, 0.045 * H, 0, 0, Math.PI * 2));
    f(R.bench, () => { g.rect(0.08 * W, 0.7 * H, 0.12 * W, 0.025 * H); g.rect(0.09 * W, 0.64 * H, 0.1 * W, 0.02 * H); g.rect(0.095 * W, 0.725 * H, 0.008 * W, 0.05 * H); g.rect(0.18 * W, 0.725 * H, 0.008 * W, 0.05 * H); });
  }
  // 标题单独一层更密的点，盖在天空上（不在天空里挖洞）
  function paintTitle(g, W, H) {
    g.fillStyle = K.region(1);
    g.font = wk.font('ZCOOL XiaoWei', Math.round(0.17 * H));
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('午后花园', 0.47 * W, 0.17 * H);
  }
  wk.film = {
    R,
    views(s) {
      return {
        full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 },
        flowers: { cx: 0.72 * s.W, cy: 0.72 * s.H, zoom: 1.7 },
        tree: { cx: 0.36 * s.W, cy: 0.5 * s.H, zoom: 1.3 },
      };
    },
    blend: K.blendView,
    /** st: 每个区域名 → 点出进度 */
    scene(ctx, s, v, st) {
      const B = K.build(s, { key: 'huayuan', paint, sets, spacing: 10, size: 4.6, seed: 7 });
      K.ground(ctx, s);
      ctx.save();
      K.view(ctx, s, v);
      const cull = K.visible(s, v);
      for (const [name, id] of Object.entries(R)) if (name !== 'title') K.paint(ctx, B.byRegion.get(id), { progress: st[name] ?? 0, cull });
      if (st.title > 0) {
        const T = K.build(s, { key: 'huayuan-title', paint: paintTitle, sets: { 0: [], 1: [P.navy, P.navy, P.blue, P.violet] }, spacing: 6, size: 3.4, seed: 9 });
        K.paint(ctx, T.byRegion.get(1), { progress: st.title, cull });
      }
      ctx.restore();
    },
  };
})();

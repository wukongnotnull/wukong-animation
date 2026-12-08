// 全片同一幅点彩：午后花园。区域图与每个区域的点色表。
(function () {
  const K = wk.dots, P = wk.dots.palette;
  const R = { sky: 0, far: 1, lawn: 2, path: 3, crown: 4, trunk: 5, red: 6, yellow: 7, bench: 8, title: 9, sun: 10, skyHi: 11, cloud: 12, shade: 13, crownLit: 14 };
  const sets = {
    // 天空只用蓝、浅蓝、白，掺一点点玫瑰色；高处偏蓝紫，低处偏白
    [R.sky]: [P.sky, P.sky, P.sky, P.sky, P.white, P.white, P.blue, P.rose],
    [R.skyHi]: [P.blue, P.sky, P.sky, P.blue, P.sky, P.violet],
    [R.cloud]: [P.white, P.white, P.white, P.white, P.white, P.sky, P.rose],
    [R.sun]: [P.yellow, P.white, P.yellow, P.orange],
    [R.far]: [P.teal, P.green, P.blue, P.violet, P.green],
    [R.lawn]: [P.green, P.lime, P.lime, P.yellow, P.teal, P.green],
    [R.shade]: [P.teal, P.blue, P.green, P.violet, P.teal, P.navy],
    [R.path]: [P.orange, P.yellow, P.rose, P.brown, P.yellow],
    [R.crown]: [P.green, P.teal, P.green, P.blue, P.green, P.teal],
    [R.crownLit]: [P.lime, P.yellow, P.lime, P.green, P.lime],
    [R.trunk]: [P.brown, P.violet, P.navy, P.brown],
    [R.red]: [P.red, P.red, P.magenta, P.orange, P.green],
    [R.yellow]: [P.yellow, P.yellow, P.orange, P.white, P.lime],
    [R.bench]: [P.brown, P.orange, P.red, P.navy],
  };
  function paint(g, W, H) {
    const f = (id, draw) => { g.fillStyle = K.region(id); g.beginPath(); draw(); g.fill(); };
    const blobs = (list) => () => list.forEach(([x, y, rx, ry]) => { g.moveTo((x + rx) * W, y * H); g.ellipse(x * W, y * H, rx * W, ry * H, 0, 0, Math.PI * 2); });
    f(R.skyHi, () => { g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, 0.15 * H); for (let i = 20; i >= 0; i--) g.lineTo((i / 20) * W, (0.16 + 0.025 * Math.sin(i * 1.3)) * H); });
    // 一朵大云：片名点在云上，深色的字衬着近白的底才看得清
    f(R.cloud, blobs([[0.47, 0.185, 0.29, 0.1], [0.33, 0.15, 0.11, 0.085], [0.47, 0.115, 0.14, 0.085], [0.61, 0.15, 0.11, 0.085]]));
    f(R.sun, () => g.arc(0.88 * W, 0.2 * H, 0.06 * H, 0, Math.PI * 2));
    f(R.far, () => { g.moveTo(0, 0.5 * H); for (let i = 0; i <= 20; i++) g.lineTo((i / 20) * W, (0.36 + 0.04 * Math.sin(i * 1.7) + 0.02 * Math.sin(i * 4.1)) * H); g.lineTo(W, 0.5 * H); });
    f(R.lawn, () => g.rect(0, 0.5 * H, W, 0.5 * H));
    f(R.path, () => { g.moveTo(0.5 * W, 0.5 * H); g.quadraticCurveTo(0.44 * W, 0.72 * H, 0.36 * W, H); g.lineTo(0.62 * W, H); g.quadraticCurveTo(0.56 * W, 0.72 * H, 0.54 * W, 0.5 * H); });
    f(R.shade, blobs([[0.22, 0.745, 0.15, 0.04]]));
    f(R.trunk, () => { g.moveTo(0.222 * W, 0.44 * H); g.lineTo(0.25 * W, 0.44 * H); g.lineTo(0.258 * W, 0.74 * H); g.lineTo(0.212 * W, 0.74 * H); });
    f(R.crown, blobs([[0.17, 0.36, 0.09, 0.12], [0.25, 0.27, 0.11, 0.12], [0.32, 0.37, 0.09, 0.12], [0.235, 0.41, 0.13, 0.1]]));
    f(R.crownLit, blobs([[0.285, 0.235, 0.065, 0.065], [0.35, 0.33, 0.05, 0.07], [0.2, 0.3, 0.04, 0.05]]));
    f(R.red, blobs([[0.8, 0.8, 0.14, 0.08], [0.69, 0.84, 0.05, 0.04], [0.9, 0.74, 0.06, 0.04]]));
    f(R.yellow, blobs([[0.68, 0.66, 0.09, 0.045], [0.6, 0.675, 0.03, 0.025]]));
    f(R.bench, () => { g.rect(0.08 * W, 0.7 * H, 0.12 * W, 0.025 * H); g.rect(0.09 * W, 0.64 * H, 0.1 * W, 0.02 * H); g.rect(0.095 * W, 0.725 * H, 0.008 * W, 0.05 * H); g.rect(0.18 * W, 0.725 * H, 0.008 * W, 0.05 * H); });
  }
  // 标题单独一层更密的点，盖在云上（不在云里挖洞）
  function paintTitle(g, W, H) {
    g.fillStyle = K.region(1);
    g.font = wk.font('ZCOOL XiaoWei', Math.round(0.15 * H));
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('午后花园', 0.47 * W, 0.175 * H);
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
        const T = K.build(s, { key: 'huayuan-title', paint: paintTitle, sets: { 0: [], 1: [P.navy, P.navy, P.navy, P.blue] }, spacing: 5, size: 3.1, seed: 9, map: 2 });
        K.paint(ctx, T.byRegion.get(1), { progress: st.title, cull });
      }
      ctx.restore();
    },
  };
})();

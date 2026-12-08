// 全片同一幅油画：秋天的树林与小路。各区域的笔触在第一次用到时生成并按尺寸记住（纯函数结果）。
(function () {
  const I = wk.impasto, P = wk.impasto.palette;
  const memo = {};
  /** 一团不规则的形（树冠的一个叶团、太阳）：圆周上的半径按几个正弦起伏。 */
  function blob(cx, cy, r, k = 0) {
    const pts = [];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; pts.push([cx + Math.cos(a) * r * (1 + 0.16 * Math.sin(i * 2.3 + k) + 0.08 * Math.sin(i * 5.1 + k * 2)), cy + Math.sin(a) * r * 0.86 * (1 + 0.12 * Math.sin(i * 3.7 + k))]); }
    return pts;
  }
  // 树冠由几个叶团攒成（中心、左、右、顶、左下），不是一个圆球；[相对 x, 相对 y, 半径比例, 颜色]
  const LOBES = [
    [0, 0.05, 0.72, ['amber', 'gold', 'amber', 'crimson']],
    [-0.74, 0.2, 0.5, ['amber', 'crimson', 'crimson', 'leaf']],
    [0.7, 0.1, 0.55, ['gold', 'amber', 'crimson', 'leaf']],
    [0.18, -0.58, 0.55, ['sun', 'gold', 'gold', 'amber']],
    [-0.4, -0.42, 0.45, ['gold', 'gold', 'amber']],
    [0.3, 0.55, 0.4, ['crimson', 'crimson', 'leaf']],
  ];
  const lobes = (t) => LOBES.map(([dx, dy, k, colors], i) => ({ poly: blob(t.x + dx * t.r, t.y - t.h * 0.78 + dy * t.r, k * t.r, i * 1.7), colors: colors.map((c) => P[c]) }));
  function build(s) {
    const key = `${s.W}x${s.H}`;
    if (memo[key]) return memo[key];
    const W = s.W, H = s.H, u = s.u;
    const sky = [[0, 0], [W, 0], [W, 0.47 * H], [0, 0.47 * H]];
    const hills = [[0, 0.5 * H], [0.15 * W, 0.42 * H], [0.35 * W, 0.45 * H], [0.55 * W, 0.4 * H], [0.8 * W, 0.44 * H], [W, 0.41 * H], [W, 0.53 * H], [0, 0.53 * H]];
    const ground = [[0, 0.52 * H], [W, 0.52 * H], [W, H], [0, H]];
    const path = [[0.47 * W, 0.52 * H], [0.53 * W, 0.52 * H], [0.78 * W, H], [0.28 * W, H]];
    const trees = [
      { x: 0.2 * W, y: 0.72 * H, h: 0.6 * H, r: 0.17 * H },
      { x: 0.84 * W, y: 0.74 * H, h: 0.58 * H, r: 0.16 * H },
      { x: 0.66 * W, y: 0.6 * H, h: 0.28 * H, r: 0.085 * H },
    ];
    const out = {
      sky, hills, ground, path, trees,
      // 铺底也是看得见的大笔触：稀薄的褐色横扫，不是一整块平色
      baseS: I.field({ poly: [[-0.05 * W, 0.47 * H], [1.05 * W, 0.47 * H], [1.05 * W, 1.05 * H], [-0.05 * W, 1.05 * H]], angle: 0.04, len: 170 * u, width: 44 * u, colors: ['#8A6A4C', '#7A5A3E', P.umber, '#5E4130', '#4F3628'], jitter: 0.2, curl: 0.2, seed: 6, density: 1.1 }),
      skyS: I.field({ poly: sky, angle: 0.05, len: 90 * u, width: 22 * u, colors: [P.sky, P.sky, P.skyLight, P.cloud, P.sun], jitter: 0.15, curl: 0.15, seed: 1 }),
      hillS: I.field({ poly: hills, angle: 0.1, len: 70 * u, width: 18 * u, colors: [P.hillWarm, P.hill, P.hill], seed: 2 }),
      grassS: I.field({ poly: ground, angle: -1.35, len: 46 * u, width: 14 * u, colors: [P.grassLight, P.grass, P.leaf, P.grass, P.pathShade], jitter: 0.45, seed: 3, density: 0.9 }),
      pathS: I.field({ poly: path, angle: 0.08, len: 60 * u, width: 18 * u, colors: [P.path, P.path, P.gold, P.pathShade], jitter: 0.25, seed: 4 }),
      // 树影：太阳在正前方低处，影子朝观众这边拖下来
      shadeS: trees.map((t, i) => I.field({ poly: blob(t.x - t.r * 0.25, t.y + t.r * 0.42, t.r * 0.95, i).map(([x, y]) => [x, t.y + (y - t.y) * 0.5]), angle: 0.05, len: 54 * u * (t.r / (0.17 * H)), width: 15 * u * (t.r / (0.17 * H)), colors: ['#4E6A34', '#3F5A30', '#5A5238'], jitter: 0.25, seed: 40 + i, density: 0.9 })),
      trunkS: trees.map((t) => [
        { pts: [[t.x - t.h * 0.012, t.y], [t.x + t.h * 0.01, t.y - t.h * 0.3], [t.x - t.h * 0.006, t.y - t.h * 0.62]], width: t.h * 0.075, color: P.trunk },
        { pts: [[t.x + t.h * 0.03, t.y + t.h * 0.01], [t.x + t.h * 0.022, t.y - t.h * 0.3]], width: t.h * 0.03, color: '#6B4A33' },
        { pts: [[t.x, t.y - t.h * 0.42], [t.x + t.r * 0.42, t.y - t.h * 0.6], [t.x + t.r * 0.66, t.y - t.h * 0.72]], width: t.h * 0.035, color: P.trunk },
        { pts: [[t.x, t.y - t.h * 0.5], [t.x - t.r * 0.4, t.y - t.h * 0.64], [t.x - t.r * 0.7, t.y - t.h * 0.7]], width: t.h * 0.03, color: P.trunk },
        { pts: [[t.x - t.h * 0.004, t.y - t.h * 0.6], [t.x + t.r * 0.12, t.y - t.h * 0.86]], width: t.h * 0.028, color: P.trunk },
      ]),
      sunS: I.field({ poly: blob(0.5 * W, 0.335 * H, 84 * u), angle: 0, len: 22 * u, width: 14 * u, colors: [P.white, P.sun, P.sun, P.gold], jitter: 3, curl: 0.5, seed: 9, density: 1.6 }),
      crownS: trees.map((t, i) => {
        const k = t.r / (0.17 * H);
        // 每个叶团单独铺一层短笔，再按落笔顺序交错：先下面的深色团，后上面的亮色团
        const parts = lobes(t).map((l, j) => I.field({ poly: l.poly, angle: 0.8 + j * 0.5, len: 34 * u * Math.max(0.6, k), width: 18 * u * Math.max(0.6, k), colors: l.colors, jitter: 1.4, curl: 0.4, seed: 10 + i * 10 + j, density: 1.25 }));
        return [5, 1, 2, 0, 4, 3].flatMap((j) => parts[j]);
      }),
    };
    memo[key] = out;
    return out;
  }
  wk.film = {
    views(s) {
      return {
        full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 },
        // 推近时取景不出画布：cx 至少离左边半个视宽
        tree: { cx: 0.275 * s.W, cy: 0.36 * s.H, zoom: 1.9 },
        path: { cx: 0.52 * s.W, cy: 0.68 * s.H, zoom: 1.5 },
      };
    },
    blend: I.blendView,
    /** st: { under, sky, hills, grass, path, trunk[3], crown[3], knife, sun } */
    scene(ctx, s, v, st) {
      const O = build(s), u = s.u, W = s.W, H = s.H;
      I.canvas(ctx, s);
      ctx.save();
      I.view(ctx, s, v);
      if (st.under > 0) {
        I.underpaint(ctx, O.sky, { color: '#8A7058', alpha: 0.45, progress: st.under, u });
        I.underpaint(ctx, O.ground, { color: P.umber, alpha: 0.6, progress: st.under, u });
        I.layer(ctx, O.baseS, { progress: wk.seg(st.under, 0.15, 1), relief: 0.35, u, seed: 6 });
      }
      I.layer(ctx, O.skyS, { progress: st.sky ?? 0, relief: 0.8, u, seed: 1 });
      if (st.sun > 0) {
        I.layer(ctx, O.sunS, { progress: st.sun, relief: 0.6, u, seed: 9 });
        I.knife(ctx, { x: 0.485 * W, y: 0.31 * H, w: 46 * u, h: 22 * u, angle: -0.1, color: P.white, progress: wk.seg(st.sun, 0.6, 1), u });
      }
      I.layer(ctx, O.hillS, { progress: st.hills ?? 0, relief: 0.7, u, seed: 2 });
      I.layer(ctx, O.grassS, { progress: st.grass ?? 0, u, seed: 3 });
      I.layer(ctx, O.pathS, { progress: st.path ?? 0, u, seed: 4 });
      O.trees.forEach((t, i) => I.layer(ctx, O.shadeS[i], { progress: wk.seg(st.grass ?? 0, 0.5, 1) * (st.trunk?.[i] ?? 0), relief: 0.7, u, seed: 40 + i }));
      O.trees.forEach((t, i) => {
        I.layer(ctx, O.trunkS[i], { progress: st.trunk?.[i] ?? 0, u, seed: 20 + i });
        I.layer(ctx, O.crownS[i], { progress: st.crown?.[i] ?? 0, u, seed: 30 + i });
      });
      if (st.knife > 0) {
        const t = O.trees[0];
        [[-0.5, -0.62], [0.12, -0.95], [0.72, -0.2]].forEach(([dx, dy], i) => I.knife(ctx, { x: t.x + dx * t.r, y: t.y - t.h * 0.78 + dy * t.r, w: 40 * u, h: 22 * u, angle: -0.3 + i * 0.2, color: i === 1 ? P.white : P.sun, progress: wk.stagger(st.knife, i, 3, 0, 1, 0.5), u }));
      }
      ctx.restore();
    },
  };
})();

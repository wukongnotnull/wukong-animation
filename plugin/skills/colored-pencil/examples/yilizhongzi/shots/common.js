// 全片同一页自然笔记：左边是种子剖面的大图，右边一条土壤剖面上依次是生根、出芽、长叶。
// 各镜只传「每一步画到哪」；几何按画幅尺寸算一次后缓存。
(function () {
  const K = wk.cpencil, D = wk.dry, P = K.palette, E = D.ellipsePts;
  const cache = new Map();

  function geometry(s) {
    const key = `${s.W}x${s.H}`;
    if (cache.has(key)) return cache.get(key);
    const W = s.W, H = s.H, u = s.u, G = {};

    // ① 种子剖面（大图）
    const sx = 0.185 * W, sy = 0.56 * H, rx = 190 * u, ry = 128 * u;
    const blobAt = (k, kx, ky) => K.blob({ x: sx + (kx || 0), y: sy + (ky || 0), rx: rx * k, ry: ry * (k - 0.03 * (k < 1)), dent: 0.2, wobble: 0.02, n: 56, seed: 3 });
    const axis = K.tube([[sx - 0.4 * rx, sy - 0.16 * ry], [sx - 0.6 * rx, sy + 0.0 * ry], [sx - 0.64 * rx, sy + 0.3 * ry], [sx - 0.5 * rx, sy + 0.54 * ry]], 24 * u, 9 * u);
    const pl1 = K.leaf({ x: sx - 0.43 * rx, y: sy - 0.15 * ry, len: 78 * u, wid: 30 * u, angle: -0.42, bend: 0.12 });
    const pl2 = K.leaf({ x: sx - 0.43 * rx, y: sy - 0.1 * ry, len: 64 * u, wid: 26 * u, angle: 0.22, bend: -0.1, flip: true });
    const light = K.blob({ x: sx + 0.12 * rx, y: sy - 0.42 * ry, rx: 0.34 * rx, ry: 0.13 * ry, rot: -0.12, wobble: 0.06, n: 18, seed: 5 });
    const inner = blobAt(0.9);
    G.seed = {
      x: sx, y: sy, rx, ry, coat: blobAt(1), inner, axis, pl1, pl2, light,
      innerHoles: [axis.poly, pl1.outline, pl2.outline, light],
      coatHoles: [inner],
      warm: [...E(sx, sy, rx * 0.9, ry * 0.87, -0.75, 2.5, 26), ...E(sx - 0.2 * rx, sy - 0.26 * ry, rx * 0.78, ry * 0.72, 2.5, -0.75, 26)],
      deep: [...E(sx, sy, rx * 0.92, ry * 0.9, -0.3, 2.2, 22), ...E(sx - 0.12 * rx, sy - 0.15 * ry, rx * 0.86, ry * 0.82, 2.2, -0.3, 22)],
      coatDeep: [...E(sx, sy, rx * 1.03, ry * 1.03, -0.5, 2.3, 26), ...E(sx - 0.05 * rx, sy - 0.06 * ry, rx * 0.9, ry * 0.87, 2.3, -0.5, 26)],
    };

    // 土壤剖面
    const x0 = 0.335 * W, x1 = 0.925 * W, yTop = 0.615 * H, nz = wk.noise(21);
    const top = [], bottom = [];
    for (let x = x0; x <= x1 + 1; x += 36 * u) {
      const f = (x - x0) / (x1 - x0), edge = Math.sin(Math.PI * f) ** 0.35;
      top.push([x, yTop + nz.n1(x / (130 * u)) * 5 * u]);
      bottom.push([x, yTop + (0.285 * H + nz.n1(x / (160 * u) + 9) * 16 * u) * (0.55 + 0.45 * edge)]);
    }
    G.ground = top;
    G.soil = [...top, ...bottom.slice().reverse()];
    G.soilLow = [...top.map(([x, y]) => [x, y + 0.145 * H + nz.n1(x / (170 * u) + 4) * 34 * u]), ...bottom.slice().reverse()];
    G.pebbles = [[0.372, 0.705, 15, 10], [0.402, 0.815, 19, 12], [0.498, 0.79, 13, 9], [0.542, 0.7, 17, 11], [0.578, 0.84, 14, 10], [0.705, 0.79, 18, 12], [0.742, 0.69, 12, 9], [0.895, 0.735, 16, 11], [0.762, 0.855, 13, 9], [0.885, 0.835, 12, 8]]
      .map(([fx, fy, a, b], i) => K.blob({ x: fx * W, y: fy * H, rx: a * u, ry: b * u, rot: i * 0.7, wobble: 0.1, n: 14, seed: 30 + i }));
    G.tufts = [0.36, 0.515, 0.565, 0.71, 0.9].map((fx, i) => {
      const x = fx * W, y = yTop + nz.n1(x / (130 * u)) * 5 * u, r = wk.rng(50 + i);
      return [-1, 0, 1, 2].map((j) => [[x + j * 6 * u, y + 2 * u], [x + j * 8 * u + r.range(-4, 4) * u, y - r.range(16, 30) * u]]);
    });

    const seedAt = (x, y, k, rot, seed) => K.blob({ x, y, rx: 40 * u * k, ry: 28 * u * k, rot, dent: 0.14, dentAt: 1.9, dentWidth: 0.2, wobble: k < 1 ? 0.07 : 0.03, n: 26, seed });
    const laterals = (ax, list) => list.map(([f, dx, dy, len]) => {
      const q = ax[Math.round(f * (ax.length - 1))], p = [q[0] + dx * (wk.lerp(13, 3, f) / 2 + 1.5) * u, q[1]];
      return K.tube([p, [p[0] + dx * len * 0.5 * u, p[1] + dy * len * 0.35 * u], [p[0] + dx * len * u, p[1] + dy * len * u]], 4.5 * u, 1.6 * u);
    });

    // ② 生根
    const ax2 = 0.445 * W;
    const rootA = K.tube([[ax2 - 6 * u, 0.685 * H + 22 * u], [ax2 - 11 * u, 0.757 * H], [ax2 + 6 * u, 0.818 * H], [ax2 + 1 * u, 0.868 * H]], 12 * u, 3 * u);
    const hairs = [];
    for (let i = 0; i < 16; i++) {
      const f = 0.3 + (i / 16) * 0.55, p = rootA.axis[Math.round(f * (rootA.axis.length - 1))], sd = i % 2 ? 1 : -1, r = wk.rng(70 + i);
      hairs.push([[p[0] + sd * 4 * u, p[1]], [p[0] + sd * r.range(13, 22) * u, p[1] + r.range(-3, 7) * u]]);
    }
    G.a = { x: ax2, seed: seedAt(ax2, 0.685 * H, 1, -0.25, 61), root: rootA, hairs };

    // ③ 出芽
    const bx = 0.63 * W;
    const rootB = K.tube([[bx + 4 * u, 0.69 * H + 22 * u], [bx + 12 * u, 0.775 * H], [bx - 4 * u, 0.84 * H], [bx + 3 * u, 0.885 * H]], 12 * u, 3 * u);
    const tipB = [bx + 25 * u, 0.578 * H];
    G.b = {
      x: bx, seed: seedAt(bx, 0.69 * H, 1, 0.2, 62), root: rootB,
      lat: laterals(rootB.axis, [[0.3, -1, 0.45, 52], [0.42, 1, 0.5, 46], [0.58, -1, 0.6, 44], [0.72, 1, 0.55, 38]]),
      under: K.tube([[bx - 8 * u, 0.69 * H - 22 * u], [bx - 14 * u, 0.648 * H], [bx - 12 * u, yTop + 3 * u]], 11 * u, 10 * u),
      above: K.tube([[bx - 12 * u, yTop + 3 * u], [bx - 14 * u, 0.578 * H], [bx - 5 * u, 0.548 * H], [bx + 13 * u, 0.55 * H], tipB], 10 * u, 7.5 * u),
      tip: [K.leaf({ x: tipB[0] - 2 * u, y: tipB[1] - 3 * u, len: 40 * u, wid: 19 * u, angle: 1.15, bend: 0.1 }), K.leaf({ x: tipB[0] - 2 * u, y: tipB[1] - 3 * u, len: 34 * u, wid: 16 * u, angle: 1.8, bend: -0.1, flip: true })],
      crumbs: [[-34, -3, -44, -13], [-26, -8, -31, -20], [8, -6, 14, -18], [18, -2, 30, -9], [-40, 2, -52, 1]].map(([a, b, c, d]) => [[bx - 12 * u + a * u, yTop + b * u], [bx - 12 * u + c * u, yTop + d * u]]),
    };

    // ④ 长叶
    const cx = 0.82 * W, topC = [cx, 0.335 * H];
    const rootC = K.tube([[cx + 2 * u, 0.705 * H], [cx - 9 * u, 0.775 * H], [cx + 7 * u, 0.835 * H], [cx, 0.882 * H]], 13 * u, 3 * u);
    const lf1 = K.leaf({ x: topC[0] - 2 * u, y: topC[1] + 4 * u, len: 158 * u, wid: 84 * u, angle: -2.62, bend: -0.1, flip: true });
    const lf2 = K.leaf({ x: topC[0] + 2 * u, y: topC[1] + 4 * u, len: 172 * u, wid: 90 * u, angle: -0.5, bend: 0.1 });
    const bud = K.leaf({ x: topC[0], y: topC[1] + 2 * u, len: 44 * u, wid: 18 * u, angle: -1.45, bend: 0.06 });
    const above = K.tube([[cx + 2 * u, yTop + 3 * u], [cx - 5 * u, 0.52 * H], [cx + 6 * u, 0.425 * H], [topC[0], topC[1] + 6 * u]], 12 * u, 7 * u);
    G.c = {
      x: cx, seed: seedAt(cx, 0.69 * H, 0.74, -0.1, 63), root: rootC,
      lat: laterals(rootC.axis, [[0.18, -1, 0.3, 74], [0.28, 1, 0.35, 84], [0.42, -1, 0.5, 70], [0.52, 1, 0.5, 62], [0.66, -1, 0.65, 52], [0.76, 1, 0.6, 44], [0.88, -1, 0.9, 30]]),
      under: K.tube([[cx, 0.69 * H - 15 * u], [cx + 4 * u, 0.645 * H], [cx + 2 * u, yTop + 3 * u]], 12.5 * u, 12 * u),
      above, lf1, lf2, bud,
      stemDark: [...above.axis, ...above.right.slice().reverse()],
    };
    G.sky = E(cx + 6 * u, 0.35 * H, 400 * u, 250 * u, 0, Math.PI * 2, 12);
    // 阳光与水
    const sun = [0.545 * W, 0.215 * H], sr = 50 * u;
    G.sun = {
      x: sun[0], y: sun[1], r: sr, disk: K.blob({ x: sun[0], y: sun[1], rx: sr, ry: sr, wobble: 0.03, n: 28, seed: 85 }),
      warm: [...E(sun[0], sun[1], sr, sr, -0.6, 2.4, 18), ...E(sun[0] - 0.3 * sr, sun[1] - 0.3 * sr, sr * 0.9, sr * 0.9, 2.4, -0.6, 18)],
      rays: Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2 + 0.2, r0 = sr * 1.3, r1 = sr * (i % 2 ? 1.62 : 1.85); return [[sun[0] + Math.cos(a) * r0, sun[1] + Math.sin(a) * r0], [sun[0] + Math.cos(a) * r1, sun[1] + Math.sin(a) * r1]]; }),
    };
    G.drops = [[0.405, 0.5, 13], [0.432, 0.552, 10], [0.386, 0.558, 9]].map(([fx, fy, r]) => K.drop({ x: fx * W, y: fy * H, r: r * u }));
    G.skyHoles = [lf1.outline, lf2.outline, bud.outline];
    G.soilHoles = [...G.pebbles, G.a.seed, G.a.root.poly, G.b.seed, G.b.root.poly, G.b.under.poly, ...G.b.lat.map((t) => t.poly), G.c.seed, G.c.root.poly, G.c.under.poly, ...G.c.lat.map((t) => t.poly)];
    cache.set(key, G);
    return G;
  }

  /** 一条带子（根、茎）：起稿两条边 → 浅色铺底 → 定形。k 为长出的进度，tint 为上色进度。 */
  function tube(g, t, u, k, tint, colors, seed, firm) {
    if (k <= 0) return;
    if (tint > 0) K.layers(g, t.poly, colors, { u, progress: tint, seed });
    K.sketch(g, t.left, { u, progress: k, seed });
    K.sketch(g, t.right, { u, progress: k, seed: seed + 1 });
    if (firm > 0) K.contour(g, t.right, { u, color: colors.firm || P.brown, weight: 0.8, alpha: 0.6, progress: firm, seed: seed + 2 });
  }

  /** 土里的小种子：起稿 → 赭褐叠色 → 定形。 */
  function smallSeed(g, poly, u, line, color, seed) {
    if (color > 0) K.layers(g, poly, [{ color: P.sienna, angle: 0.7, spacing: 3.2 * u, len: 20 * u, alpha: 0.7 }, { color: P.brown, angle: 0.95, spacing: 3.4 * u, len: 18 * u, alpha: 0.6 }], { u, progress: color, seed });
    K.sketch(g, K.ring(poly), { u, progress: line, seed });
    if (color > 0.6) K.contour(g, K.ring(poly), { u, color: P.umber, weight: 0.85, progress: wk.seg(color, 0.6, 1), seed: seed + 3 });
  }

  /** 一片叶：起稿 → 嫩绿铺底（留高光）→ 背光半片叠叶绿与墨绿 → 叶脉与定形。 */
  function leaf(g, lf, u, line, color, seed, small) {
    if (color > 0) {
      K.layers(g, lf.outline, [
        { color: P.lime, angle: -0.7, spacing: 3.6 * u, len: small ? 16 * u : 36 * u, alpha: 0.72 },
        { color: P.green, poly: lf.lower, angle: -1.0, spacing: 3.8 * u, len: small ? 14 * u : 30 * u, alpha: 0.62 },
        ...(small ? [] : [{ color: P.green, poly: lf.upper, angle: -0.5, spacing: 7 * u, len: 26 * u, alpha: 0.3 }, { color: P.pine, poly: lf.lower, angle: -1.25, spacing: 6 * u, len: 24 * u, alpha: 0.42 }]),
      ], { u, progress: color, seed, holes: small ? undefined : [lf.light] });
    }
    K.sketch(g, K.ring(lf.outline), { u, progress: line, seed });
    K.sketch(g, lf.rib, { u, progress: wk.seg(line, 0.5, 1), seed: seed + 1 });
    const firm = wk.seg(color, 0.7, 1);
    if (firm > 0) {
      K.contour(g, K.ring(lf.outline), { u, color: P.pine, weight: small ? 0.7 : 0.95, progress: firm, seed: seed + 2 });
      K.contour(g, lf.rib, { u, color: P.pine, weight: 0.7, alpha: 0.7, progress: firm, seed: seed + 3 });
      if (!small) lf.veins.forEach((v, i) => K.contour(g, v, { u, color: P.pine, weight: 0.5, alpha: 0.5, passes: 1, progress: wk.stagger(firm, i, lf.veins.length, 0, 1, 0.6), seed: seed + 10 + i }));
    }
  }

  const ROOT = [{ color: P.cream, angle: 1.2, spacing: 3.4 * 1, len: 14, alpha: 0.6 }];
  const rootColors = (u) => Object.assign(ROOT.map((c) => ({ ...c, spacing: c.spacing * u, len: c.len * u })), { firm: P.brown });
  const stemColors = (u) => Object.assign([{ color: P.lime, angle: 1.3, spacing: 3.2 * u, len: 16 * u, alpha: 0.75 }], { firm: P.pine });

  const DONE = {
    s01: { seedLine: 1, seedColor: 1, seedFirm: 1, seedLabels: 1, cap1: 1, ground: 1, a: { seed: 1 } },
  };
  DONE.s02 = { ...DONE.s01, water: 1, a: { seed: 1, color: 1, root: 1, hairs: 1, tint: 1 }, cap2: 1, soil: 0.42, b: { seed: 1 } };
  DONE.s03 = { ...DONE.s02, soil: 0.7, b: { seed: 1, color: 1, root: 1, lat: 1, stem: 1, tip: 1, tint: 1, crumbs: 1 }, cap3: 1, c: { seed: 1 } };

  wk.film = {
    done: DONE,
    views(s) {
      return {
        seed: { cx: 0.19 * s.W, cy: 0.565 * s.H, zoom: 2.3 },
        root: { cx: 0.47 * s.W, cy: 0.69 * s.H, zoom: 2.1 },
        sprout: { cx: 0.6 * s.W, cy: 0.67 * s.H, zoom: 1.5 },
        full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 },
      };
    },
    blend: D.blendView,
    /**
     * st: { seedLine, seedColor, seedFirm, seedLabels, cap1, ground, soil,
     *       a: { seed, color, root, hairs, tint }, cap2,
     *       b: { seed, color, root, lat, stem, tip, tint, crumbs }, cap3,
     *       c: { seed, color, root, lat, stem, leaves, tint }, cap4, water, sun, sky, labels, title, swatch }
     */
    scene(ctx, s, v, st) {
      const G = geometry(s), u = s.u, W = s.W, H = s.H, view = D.view(s, v);
      const a = st.a || {}, b = st.b || {}, c = st.c || {};
      K.paper(ctx, s);
      K.layer(ctx, s, { view }, (g) => {
        // 天空：几排很松的天蓝排线，给叶子让出位置
        if (st.sky > 0) K.shade(g, G.sky, { u, color: P.sky, angle: -0.35, spacing: 8 * u, len: 78 * u, width: 2.8 * u, alpha: 0.5, loose: true, holes: G.skyHoles, sweep: 0, progress: st.sky, seed: 90 });

        // 土壤：浅赭石铺底 → 赭褐压下半 → 蓝紫与深褐压最底，从左往右扫过；根、种子、石子留白
        if (st.soil > 0) {
          const k = st.soil;
          K.shade(g, G.soil, { u, color: P.sienna, angle: 0.12, spacing: 4.4 * u, len: 62 * u, width: 2.6 * u, alpha: 0.62, holes: G.soilHoles, sweep: 0, progress: k, seed: 101 });
          K.shade(g, G.soil, { u, color: P.brown, angle: 0.5, spacing: 7.5 * u, len: 40 * u, width: 2.4 * u, alpha: 0.4, holes: G.soilHoles, sweep: 0, progress: k * 0.97, seed: 102 });
          K.shade(g, G.soilLow, { u, color: P.umber, angle: -0.25, spacing: 6.5 * u, len: 46 * u, width: 2.4 * u, alpha: 0.42, holes: G.soilHoles, sweep: 0, bounds: D.bbox(G.soil), progress: k * 0.94, seed: 103 });
          K.shade(g, G.soilLow, { u, color: P.violet, angle: 0.85, spacing: 11 * u, len: 34 * u, width: 2.2 * u, alpha: 0.34, holes: G.soilHoles, sweep: 0, bounds: D.bbox(G.soil), progress: k * 0.9, seed: 104 });
        }
        if (st.ground > 0) {
          K.sketch(g, G.ground, { u, progress: st.ground, seed: 20 });
          K.contour(g, G.ground, { u, color: P.umber, weight: 0.9, alpha: 0.6, progress: wk.seg(st.soil ?? 0, 0, 1) , seed: 21 });
          G.pebbles.forEach((p, i) => K.sketch(g, K.ring(p), { u, progress: wk.stagger(st.ground, i, G.pebbles.length, 0.3, 1, 0.6), seed: 22 + i }));
          G.tufts.forEach((tf, i) => tf.forEach((bl, j) => K.contour(g, bl, { u, color: j % 2 ? P.green : P.pine, weight: 0.8, alpha: 0.75, passes: 1, progress: wk.clamp((st.soil ?? 0) * 3.2 - i * 0.55 - j * 0.05), seed: 200 + i * 4 + j })));
        }

        // ① 种子剖面
        const S = G.seed;
        if (st.seedColor > 0) {
          const k = st.seedColor;
          K.layers(g, S.inner, [
            { color: P.cream, angle: -0.85, spacing: 3.8 * u, len: 50 * u, alpha: 0.78 },
            { color: P.ochre, poly: S.warm, within: S.inner, angle: -0.6, spacing: 4.6 * u, len: 42 * u, alpha: 0.5 },
            { color: P.ochre, poly: S.deep, within: S.inner, angle: -0.3, spacing: 5 * u, len: 30 * u, alpha: 0.45 },
            { color: P.violet, poly: S.deep, within: S.inner, angle: -1.15, spacing: 6 * u, len: 30 * u, alpha: 0.36 },
          ], { u, progress: wk.seg(k, 0, 0.75), seed: 4, holes: S.innerHoles });
          K.layers(g, S.coat, [
            { color: P.sienna, angle: 0.9, spacing: 3 * u, len: 20 * u, alpha: 0.75 },
            { color: P.brown, angle: 1.2, spacing: 3.2 * u, len: 18 * u, alpha: 0.7 },
            { color: P.umber, poly: S.coatDeep, within: S.coat, angle: 0.65, spacing: 4 * u, len: 16 * u, alpha: 0.55 },
          ], { u, progress: wk.seg(k, 0.15, 0.85), seed: 5, holes: S.coatHoles, sweep: 0.6 });
          const ke = wk.seg(k, 0.55, 1);
          if (ke > 0) {
            K.layers(g, S.axis.poly, [{ color: P.lime, angle: 1.35, spacing: 3.2 * u, len: 18 * u, alpha: 0.8 }, { color: P.green, poly: [...S.axis.axis, ...S.axis.left.slice().reverse()], angle: 1.1, spacing: 4 * u, len: 14 * u, alpha: 0.5 }], { u, progress: ke, seed: 6 });
          }
          leaf(g, S.pl1, u, 0, wk.seg(k, 0.6, 1), 7, true);
          leaf(g, S.pl2, u, 0, wk.seg(k, 0.65, 1), 8, true);
        }
        if (st.seedLine > 0) {
          const k = st.seedLine;
          K.sketch(g, K.ring(S.coat), { u, progress: wk.seg(k, 0, 0.5), seed: 1 });
          K.sketch(g, K.ring(S.inner), { u, progress: wk.seg(k, 0.3, 0.75), seed: 2 });
          K.sketch(g, S.axis.left, { u, progress: wk.seg(k, 0.6, 0.9), seed: 3 });
          K.sketch(g, S.axis.right, { u, progress: wk.seg(k, 0.65, 0.95), seed: 4 });
          K.sketch(g, K.ring(S.pl1.outline), { u, progress: wk.seg(k, 0.75, 1), seed: 5 });
          K.sketch(g, K.ring(S.pl2.outline), { u, progress: wk.seg(k, 0.8, 1), seed: 6 });
        }
        if (st.seedFirm > 0) {
          const k = st.seedFirm;
          K.contour(g, K.ring(S.coat), { u, color: P.umber, weight: 1.15, progress: wk.seg(k, 0, 0.6), seed: 11 });
          K.contour(g, K.ring(S.inner), { u, color: P.brown, weight: 0.8, alpha: 0.6, progress: wk.seg(k, 0.3, 0.8), seed: 12 });
          K.contour(g, S.axis.left, { u, color: P.pine, weight: 0.8, alpha: 0.7, progress: wk.seg(k, 0.5, 1), seed: 13 });
          K.contour(g, S.axis.right, { u, color: P.pine, weight: 0.8, alpha: 0.7, progress: wk.seg(k, 0.55, 1), seed: 14 });
        }
        if (st.seedLabels > 0) {
          const k = st.seedLabels, sz = 44 * u;
          K.label(g, '种皮', { x: S.x + 150 * u, y: S.y - 168 * u, to: [S.x + 112 * u, S.y - 100 * u], size: sz, u, progress: wk.stagger(k, 0, 3, 0, 1, 0.3), seed: 31 });
          K.label(g, '子叶', { x: S.x + 6 * u, y: S.y + 200 * u, to: [S.x + 52 * u, S.y + 48 * u], size: sz, u, progress: wk.stagger(k, 1, 3, 0, 1, 0.3), seed: 32 });
          K.label(g, '胚', { x: S.x - 292 * u, y: S.y + 172 * u, to: [S.x - 0.62 * S.rx, S.y + 0.22 * S.ry], size: sz, u, progress: wk.stagger(k, 2, 3, 0, 1, 0.3), seed: 33 });
        }

        // ② 生根
        tube(g, G.a.root, u, a.root ?? 0, a.tint ?? 0, rootColors(u), 300, a.tint ?? 0);
        G.a.hairs.forEach((h, i) => K.sketch(g, h, { u, width: 1.1 * u, color: P.brown, alpha: 0.6, progress: wk.stagger(a.hairs ?? 0, i, G.a.hairs.length, 0, 1, 0.7), seed: 310 + i }));
        smallSeed(g, G.a.seed, u, a.seed ?? 0, a.color ?? 0, 320);

        // ③ 出芽
        tube(g, G.b.root, u, b.root ?? 0, b.tint ?? 0, rootColors(u), 400, b.tint ?? 0);
        G.b.lat.forEach((t, i) => tube(g, t, u, wk.stagger(b.lat ?? 0, i, G.b.lat.length, 0, 1, 0.5), b.tint ?? 0, rootColors(u), 410 + i * 3, 0));
        tube(g, G.b.under, u, wk.seg(b.stem ?? 0, 0, 0.3), b.tint ?? 0, rootColors(u), 430, b.tint ?? 0);
        tube(g, G.b.above, u, wk.seg(b.stem ?? 0, 0.3, 1), b.tint ?? 0, stemColors(u), 440, b.tint ?? 0);
        G.b.tip.forEach((lf, i) => leaf(g, lf, u, wk.seg(b.tip ?? 0, i * 0.2, 0.8 + i * 0.2), b.tint ?? 0, 450 + i * 30, true));
        G.b.crumbs.forEach((cr, i) => K.contour(g, cr, { u, color: P.umber, weight: 0.8, alpha: 0.7, passes: 1, progress: wk.stagger(b.crumbs ?? 0, i, G.b.crumbs.length, 0, 1, 0.5), seed: 480 + i }));
        smallSeed(g, G.b.seed, u, b.seed ?? 0, b.color ?? 0, 490);

        // ④ 长叶
        tube(g, G.c.root, u, c.root ?? 0, c.tint ?? 0, rootColors(u), 500, c.tint ?? 0);
        G.c.lat.forEach((t, i) => tube(g, t, u, wk.stagger(c.lat ?? 0, i, G.c.lat.length, 0, 1, 0.5), c.tint ?? 0, rootColors(u), 510 + i * 3, 0));
        tube(g, G.c.under, u, wk.seg(c.stem ?? 0, 0, 0.15), c.tint ?? 0, rootColors(u), 540, c.tint ?? 0);
        tube(g, G.c.above, u, wk.seg(c.stem ?? 0, 0.15, 1), c.tint ?? 0, stemColors(u), 550, c.tint ?? 0);
        if ((c.tint ?? 0) > 0.4) K.shade(g, G.c.stemDark, { u, color: P.green, angle: 1.2, spacing: 3.6 * u, len: 14 * u, alpha: 0.55, progress: wk.seg(c.tint, 0.4, 1), seed: 556 });
        leaf(g, G.c.lf1, u, wk.seg(c.leaves ?? 0, 0, 0.6), c.color ?? 0, 560, false);
        leaf(g, G.c.lf2, u, wk.seg(c.leaves ?? 0, 0.25, 0.85), wk.seg(c.color ?? 0, 0.12, 1), 600, false);
        leaf(g, G.c.bud, u, wk.seg(c.leaves ?? 0, 0.7, 1), wk.seg(c.color ?? 0, 0.5, 1), 640, true);
        smallSeed(g, G.c.seed, u, c.seed ?? 0, c.color2 ?? c.tint ?? 0, 660);

        // 水滴与太阳
        if (st.water > 0) {
          G.drops.forEach((d, i) => {
            const k = wk.stagger(st.water, i, G.drops.length, 0, 0.75, 0.4);
            if (k <= 0) return;
            K.shade(g, d, { u, color: P.sky, angle: 1.1, spacing: 3 * u, len: 12 * u, alpha: 0.85, progress: wk.seg(k, 0.4, 1), seed: 750 + i });
            K.sketch(g, K.ring(d), { u, progress: wk.seg(k, 0, 0.6), seed: 753 + i });
            K.contour(g, K.ring(d), { u, color: P.violet, weight: 0.7, alpha: 0.6, passes: 1, progress: wk.seg(k, 0.7, 1), seed: 756 + i });
          });
          K.write(g, '水', { x: 0.452 * W, y: 0.535 * H, size: 40 * u, color: P.violet, progress: wk.seg(st.water, 0.6, 1) });
        }
        if (st.sun > 0) {
          const k = st.sun, N = G.sun;
          K.layers(g, N.disk, [{ color: P.yellow, angle: -0.8, spacing: 3.4 * u, len: 30 * u, alpha: 0.85 }, { color: P.ochre, poly: N.warm, angle: -0.5, spacing: 4.4 * u, len: 22 * u, alpha: 0.6 }], { u, progress: wk.seg(k, 0.2, 0.75), seed: 760 });
          K.sketch(g, K.ring(N.disk), { u, progress: wk.seg(k, 0, 0.35), seed: 761 });
          K.contour(g, K.ring(N.disk), { u, color: P.ochre, weight: 0.9, progress: wk.seg(k, 0.6, 0.85), seed: 762 });
          N.rays.forEach((ry, i) => K.contour(g, ry, { u, color: i % 2 ? P.yellow : P.ochre, weight: 1.1, alpha: 0.85, progress: wk.stagger(wk.seg(k, 0.4, 1), i, 12, 0, 1, 0.6), seed: 763 + i }));
          K.write(g, '阳光', { x: N.x, y: N.y + N.r * 2.75, size: 40 * u, color: P.ochre, alpha: 1, align: 'center', progress: wk.seg(k, 0.7, 1) });
        }

        // 图注、标注、题目、试色条
        const cap = 36 * u, capY = 0.955 * H;
        K.caption(g, 1, '种子剖面', { x: S.x, y: 0.835 * H, size: cap, u, progress: st.cap1 ?? 0, seed: 701 });
        K.caption(g, 2, '生根', { x: G.a.x, y: capY, size: cap, u, progress: st.cap2 ?? 0, seed: 702 });
        K.caption(g, 3, '出芽', { x: G.b.x, y: capY, size: cap, u, progress: st.cap3 ?? 0, seed: 703 });
        K.caption(g, 4, '长叶', { x: G.c.x, y: capY, size: cap, u, progress: st.cap4 ?? 0, seed: 704 });
        if (st.labels > 0) {
          const k = st.labels, sz = 44 * u, lx = 0.944 * W;
          K.label(g, '叶', { x: lx, y: 0.33 * H, to: [G.c.x + 128 * u, 0.288 * H], size: sz, u, progress: wk.stagger(k, 0, 3, 0, 1, 0.3), seed: 711 });
          K.label(g, '茎', { x: lx, y: 0.5 * H, to: [G.c.x + 5 * u, 0.48 * H], size: sz, u, progress: wk.stagger(k, 1, 3, 0, 1, 0.3), seed: 712 });
          K.label(g, '根', { x: lx, y: 0.8 * H, to: [G.c.x + 4 * u, 0.8 * H], size: sz, u, progress: wk.stagger(k, 2, 3, 0, 1, 0.3), seed: 713 });
        }
        if (st.title > 0) {
          K.heading(g, '一粒种子', { x: 0.055 * W, y: 0.15 * H, size: 88 * u, u, line: P.green, progress: wk.seg(st.title, 0, 0.75), seed: 720 });
          K.write(g, '发芽观察笔记 · 示意', { x: 0.058 * W, y: 0.225 * H, size: 34 * u, color: P.graphite, alpha: 1, progress: wk.seg(st.title, 0.6, 1) });
        }
        if (st.swatch > 0) K.swatches(g, [P.cream, P.ochre, P.sienna, P.brown, P.lime, P.green, P.pine, P.sky, P.violet], { x: 0.058 * W, y: 0.925 * H, w: 40 * u, h: 20 * u, gap: 12 * u, u, progress: st.swatch });
      });
    },
  };
})();

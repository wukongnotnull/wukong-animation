// 全片同一张速写：街角的一辆咖啡车。车身按两点透视投影到纸面（单位：米），各镜只传「画到哪一步」和取景。
(function () {
  const M = wk.marker, C = M.palette, TAU = Math.PI * 2;
  const cache = new Map();

  function build(s) {
    const key = `${s.W}x${s.H}`;
    if (cache.has(key)) return cache.get(key);
    const W = s.W, H = s.H;
    // 透视：绕竖轴转 phi、视点高 eye、视距 D；X 向右、Y 向上、Z 向纸里
    const phi = 0.5, cs = Math.cos(phi), sn = Math.sin(phi), D = 9.2, f = 1.2 * Math.min(W, (H * 16) / 9), eye = 1.55, ox = 0.47 * W, oy = 0.47 * H;
    const P = (X, Y, Z = 0) => { const x = X * cs + Z * sn, z = -X * sn + Z * cs + D; return [ox + (f * x) / z, oy - (f * (Y - eye)) / z]; };
    const px = (X, Z = 0) => f / (-X * sn + Z * cs + D); // 该处每米多少像素
    const qf = (x0, x1, y0, y1, z = 0) => [P(x0, y1, z), P(x1, y1, z), P(x1, y0, z), P(x0, y0, z)]; // 正面上的矩形
    const qe = (z0, z1, y0, y1, x = 1.6) => [P(x, y1, z0), P(x, y1, z1), P(x, y0, z1), P(x, y0, z0)]; // 侧面上的矩形
    const ringF = (cx, cy, r, z = 0, n = 28) => Array.from({ length: n }, (_, i) => P(cx + Math.cos((i / n) * TAU) * r, cy + Math.sin((i / n) * TAU) * r, z));
    const ringE = (cz, cy, r, x = 1.6, n = 24) => Array.from({ length: n }, (_, i) => P(x, cy + Math.sin((i / n) * TAU) * r, cz + Math.cos((i / n) * TAU) * r));
    const G = { P, px };

    G.front = qf(-1.6, 1.6, 0.55, 2.35);
    G.end = qe(0, 1.8, 0.55, 2.35);
    G.roofF = qf(-1.68, 1.68, 2.35, 2.46, -0.06);
    G.roofE = [P(1.68, 2.46, -0.06), P(1.68, 2.46, 1.86), P(1.68, 2.35, 1.86), P(1.68, 2.35, -0.06)];
    G.band = qf(-1.6, 1.6, 0.55, 0.8);
    G.chassis = qf(-1.45, 1.5, 0.36, 0.55);
    G.window = qf(-1.0, 0.9, 1.38, 2.1);
    G.menu = qf(1.08, 1.46, 1.34, 2.06);
    G.door = qe(0.5, 1.3, 0.62, 2.05);
    G.port = ringE(0.9, 1.62, 0.17);
    G.emblem = ringF(-0.2, 1.02, 0.17);

    // 遮阳篷：从车顶下沿斜着伸出来，七道条纹，前沿一排燕尾边
    const ax0 = -1.15, ax1 = 1.05, n = 7;
    G.awning = [P(ax0, 2.3, 0), P(ax1, 2.3, 0), P(ax1, 1.95, -0.95), P(ax0, 1.95, -0.95)];
    G.valance = [P(ax0, 1.95, -0.95), P(ax1, 1.95, -0.95), P(ax1, 1.79, -0.95), P(ax0, 1.79, -0.95)];
    G.stripes = [];
    G.scallops = [];
    for (let i = 0; i < n; i++) {
      const xa = wk.lerp(ax0, ax1, i / n), xb = wk.lerp(ax0, ax1, (i + 1) / n);
      G.stripes.push([P(xa, 2.3, 0), P(xb, 2.3, 0), P(xb, 1.95, -0.95), P(xa, 1.95, -0.95)]);
      G.scallops.push([P(xa, 1.95, -0.95), P(xb, 1.95, -0.95), P(xb, 1.84, -0.95), P((xa + xb) / 2, 1.78, -0.95), P(xa, 1.84, -0.95)]);
    }
    G.struts = [[P(ax0, 1.95, -0.95), P(ax0, 1.52, 0)], [P(ax1, 1.95, -0.95), P(ax1, 1.52, 0)]];

    // 吧台板
    G.counterTop = [P(-1.1, 1.3, 0), P(1.0, 1.3, 0), P(1.0, 1.3, -0.38), P(-1.1, 1.3, -0.38)];
    G.counterFront = [P(-1.1, 1.3, -0.38), P(1.0, 1.3, -0.38), P(1.0, 1.22, -0.38), P(-1.1, 1.22, -0.38)];
    G.counterSide = [P(1.0, 1.3, 0), P(1.0, 1.3, -0.38), P(1.0, 1.22, -0.38), P(1.0, 1.22, 0)];
    G.counter = [P(-1.1, 1.3, 0), P(1.0, 1.3, 0), P(1.0, 1.22, 0), P(1.0, 1.22, -0.38), P(-1.1, 1.22, -0.38), P(-1.1, 1.3, -0.38)];
    G.brackets = [-0.85, 0.75].map((x) => [P(x, 1.22, -0.3), P(x, 0.95, 0), P(x, 1.22, 0)]);

    // 窗里：咖啡机、搁板、吊灯
    G.machine = qf(-0.78, -0.2, 1.38, 1.78, 0.05);
    G.machineTop = qf(-0.7, -0.28, 1.78, 1.86, 0.05);
    G.lampCord = [P(0.55, 2.1, 0.05), P(0.55, 1.86, 0.05)];
    G.lamp = [P(0.49, 1.86, 0.05), P(0.61, 1.86, 0.05), P(0.69, 1.72, 0.05), P(0.41, 1.72, 0.05)];

    // 车轮
    G.wheels = [-0.8, 0.9].map((cx) => ({ tire: ringF(cx, 0.36, 0.36, -0.04), hub: ringF(cx, 0.36, 0.2, -0.04), cap: ringF(cx, 0.36, 0.07, -0.04, 12), fender: ringF(cx, 0.4, 0.47, 0, 24), c: P(cx, 0.36, -0.04), r: 0.36 * px(cx, -0.04) }));
    G.leg = [P(-1.42, 0.55, 0.1), P(-1.42, 0.02, 0.1)];
    G.foot = [P(-1.52, 0.02, 0.1), P(-1.32, 0.02, 0.1)];

    // 车顶招牌
    G.sign = qf(-0.85, 0.85, 2.58, 3.04, 0.12);
    G.posts = [-0.6, 0.6].map((x) => [P(x, 2.46, 0.12), P(x, 2.58, 0.12)]);
    G.signMid = P(0, 2.69, 0.12);
    G.signRot = Math.atan2(G.sign[2][1] - G.sign[3][1], G.sign[2][0] - G.sign[3][0]);

    // 吧台上的三只纸杯（在纸面上直接画：底边中点、每米像素）
    G.cups = [[0.22, 0.2], [0.47, 0.15], [0.74, 0.19]].map(([x, h]) => {
      const b = P(x, 1.3, -0.2), k = px(x, -0.2), rt = 0.062 * k, rb = 0.044 * k, hh = h * k;
      const at = (fx, fy) => [b[0] + fx, b[1] - fy];
      return {
        b, k, rt, hh,
        body: [at(-rb, 0), at(rb, 0), at(rt, hh), at(-rt, hh)],
        sleeve: [at(-wk.lerp(rb, rt, 0.28), hh * 0.28), at(wk.lerp(rb, rt, 0.28), hh * 0.28), at(wk.lerp(rb, rt, 0.7), hh * 0.7), at(-wk.lerp(rb, rt, 0.7), hh * 0.7)],
        lid: [at(-rt * 1.14, hh), at(rt * 1.14, hh), at(rt * 1.08, hh + 0.022 * k), at(rt * 0.7, hh + 0.04 * k), at(-rt * 0.7, hh + 0.04 * k), at(-rt * 1.08, hh + 0.022 * k)],
        steam: [-0.4, 0.3].map((o, j) => [at(rt * o, hh + 0.06 * k), at(rt * (o + 0.5), hh + 0.1 * k), at(rt * (o - 0.3), hh + 0.15 * k), at(rt * (o + 0.3), hh + (0.2 + j * 0.03) * k)]),
      };
    });

    // 地面：车下与车右后方的投影、路缘线、地砖缝
    G.shadow = [P(-1.5, 0, -0.1), P(1.7, 0, -0.1), P(3.2, 0, 0.55), P(3.2, 0, 2.0), P(1.75, 0, 1.95), P(-1.5, 0, 1.6)];
    G.under = [P(-1.5, 0, 0.05), P(1.6, 0, 0.05), P(1.6, 0, 1.75), P(-1.5, 0, 1.5)];
    G.curbs = [[P(-7.5, 0, -1.9), P(5.2, 0, -1.9)], [P(-7.5, 0, -2.15), P(5.2, 0, -2.15)], [P(-8, 0, 3.4), P(6, 0, 3.4)]];
    G.tiles = [[-3.6, -0.6, -1.9], [-1.9, -0.9, -1.9], [0.4, -0.7, -1.9], [2.6, -0.4, -1.9], [4.0, 0.4, -1.9]].map(([x, z0, z1]) => [P(x, 0, z0), P(x, 0, z1)]);
    G.silhouette = [P(-1.7, 0.3, 0), P(-1.7, 2.46, -0.06), P(1.7, 2.46, -0.06), P(1.7, 2.46, 1.86), P(1.7, 0.3, 1.86), P(1.7, 0.3, 0)];

    // 树
    const tb = P(-4.6, 0, 1.5), tk = px(-4.6, 1.5);
    G.tree = { c: P(-4.6, 2.95, 1.5), r: 1.02 * tk, trunk: [[tb[0] - 0.13 * tk, tb[1]], [tb[0] - 0.09 * tk, tb[1] - 2.1 * tk], [tb[0] + 0.09 * tk, tb[1] - 2.1 * tk], [tb[0] + 0.14 * tk, tb[1]]], fork: [[tb[0], tb[1] - 1.7 * tk], [tb[0] - 0.35 * tk, tb[1] - 2.35 * tk]], fork2: [[tb[0] + 0.03 * tk, tb[1] - 1.5 * tk], [tb[0] + 0.4 * tk, tb[1] - 2.2 * tk]], base: tb, k: tk };

    // 人行道上的立牌
    const bk = px(-2.9, -1.0);
    G.board = { face: [P(-3.2, 0.95, -1.0), P(-2.62, 0.95, -1.0), P(-2.56, 0.04, -1.12), P(-3.26, 0.04, -1.12)], back: [P(-2.62, 0.95, -1.0), P(-2.5, 0.04, -0.7), P(-2.56, 0.04, -1.12)], mid: P(-2.91, 0.52, -1.06), k: bk };
    G.boardShadow = [P(-3.26, 0, -1.12), P(-2.56, 0, -1.12), P(-1.95, 0, -0.75), P(-2.5, 0, -0.7)];

    // 街角的房子（只勾线）
    G.house = {
      edge: [P(2.2, 0, 3.4), P(2.2, 5.2, 3.4)],
      base: [P(2.2, 0, 3.4), P(4.2, 0, 3.4)],
      doorway: [P(2.72, 0, 3.4), P(2.72, 2.3, 3.4), P(3.42, 2.3, 3.4), P(3.42, 0, 3.4)],
      lintel: [P(2.5, 2.75, 3.4), P(4.2, 2.75, 3.4)],
      win: [P(2.6, 3.2, 3.4), P(3.3, 3.2, 3.4), P(3.3, 4.3, 3.4), P(2.6, 4.3, 3.4)],
      side: [P(2.2, 0, 3.4), P(2.2, 0, 6.5)],
    };
    cache.set(key, G);
    return G;
  }

  const seq = (k, i, n, ov = 0.45) => wk.stagger(k, i, n, 0, 1, ov);

  wk.film = {
    views(s) {
      const G = build(s);
      return {
        full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 },
        mid: { cx: G.P(0.05, 1.75, 0)[0], cy: G.P(0.05, 1.62, 0)[1], zoom: 1.55 },
        cup: { cx: G.P(0.72, 1.6, 0)[0], cy: G.P(0.72, 1.62, 0)[1], zoom: 2.4 },
      };
    },
    blend: M.blendView,
    /**
     * st: { guide, line, awning, sign, body, side, inside, counter, cups, menu, gel1,
     *       wheels, shadow, board, tree, treeLine, sky, gel2, caption }
     */
    scene(ctx, s, v, st) {
      const G = build(s), u = s.u, W = s.W, H = s.H, P = G.P;
      const k = (name) => st[name] ?? 0;
      M.paper(ctx, s);
      ctx.save();
      M.view(ctx, s, v);

      // ── 马克笔（multiply，先后只影响动画）──
      // 天空：几笔大的浅蓝，让开车身、招牌与树
      if (k('sky') > 0) {
        ctx.save();
        M.keepOut(ctx, [G.sign, G.silhouette]);
        M.swash(ctx, { x: 0.3 * W, y: 0.05 * H, w: 0.52 * W, h: 0.2 * H, u, color: C.sky, count: 4, angle: -0.1, nib: 50 * u, progress: k('sky'), seed: 31 });
        ctx.restore();
      }
      // 地面投影：一抹暖灰，车底再压一遍
      if (k('shadow') > 0) {
        M.fill(ctx, G.shadow, { u, color: C.g5, angle: 0.06, nib: 30 * u, gap: 26, alpha: 0.72, progress: wk.seg(k('shadow'), 0, 0.75), seed: 41 });
        M.fill(ctx, G.under, { u, color: C.g8, angle: 0.06, nib: 26 * u, alpha: 0.6, progress: wk.seg(k('shadow'), 0.5, 1), seed: 42 });
        M.fill(ctx, G.boardShadow, { u, color: C.g5, angle: 0.1, nib: 20 * u, alpha: 0.6, progress: wk.seg(k('shadow'), 0.6, 1), seed: 43 });
        M.fill(ctx, G.house.doorway, { u, color: C.g5, angle: Math.PI / 2, nib: 34 * u, gap: 12, alpha: 0.7, progress: wk.seg(k('shadow'), 0.3, 0.9), seed: 44 });
        M.swash(ctx, { x: G.tree.base[0] - 0.1 * G.tree.k, y: G.tree.base[1] - 0.02 * G.tree.k, w: 2.3 * G.tree.k, h: 0.3 * G.tree.k, u, color: C.g2, count: 2, angle: 0.05, nib: 22 * u, alpha: 0.85, progress: wk.seg(k('shadow'), 0.7, 1), seed: 45 });
      }
      // 树：树干一笔木色，树冠亮绿暗绿各几笔
      if (k('tree') > 0) {
        M.fill(ctx, G.tree.trunk, { u, color: C.kraft, angle: Math.PI / 2, nib: 0.16 * G.tree.k, alpha: 0.85, progress: wk.seg(k('tree'), 0, 0.3), seed: 51 });
        M.foliage(ctx, { x: G.tree.c[0], y: G.tree.c[1], r: G.tree.r, u, progress: wk.seg(k('tree'), 0.15, 1), line: k('treeLine'), seed: 52 });
      }
      // 遮阳篷：隔一道涂一道朱红，前沿的燕尾边涂两遍
      if (k('awning') > 0) {
        const dir = Math.atan2(G.awning[3][1] - G.awning[0][1], G.awning[3][0] - G.awning[0][0]);
        G.stripes.forEach((q, i) => {
          if (i % 2) return;
          const kk = seq(wk.seg(k('awning'), 0, 0.8), i / 2, 4, 0.3);
          M.fill(ctx, q, { u, color: C.red, angle: dir, nib: 34 * u, alpha: 0.85, progress: kk, seed: 60 + i });
          M.fill(ctx, G.scallops[i], { u, color: C.red, angle: 0, nib: 30 * u, alpha: 0.85, progress: wk.seg(kk, 0.6, 1), seed: 70 + i });
          M.fill(ctx, G.scallops[i], { u, color: C.red, angle: 0.4, nib: 30 * u, alpha: 0.55, progress: seq(wk.seg(k('awning'), 0.7, 1), i / 2, 4), seed: 80 + i });
        });
      }
      // 车顶招牌：黄
      if (k('sign') > 0) M.fill(ctx, G.sign, { u, color: C.yellow, angle: G.signRot, nib: 40 * u, gap: 10, alpha: 0.9, progress: k('sign'), seed: 90 });
      // 车身正面（灰面）：青绿竖着涂一遍，上下两端略留白；腰线以下再压一遍
      if (k('body') > 0) {
        ctx.save();
        M.keepOut(ctx, [G.window, G.awning, G.valance, G.menu, G.counter, G.emblem, ...G.wheels.map((w) => w.fender), ...G.cups.map((c) => c.body)]);
        M.fill(ctx, G.front, { u, color: C.teal, angle: Math.PI / 2, nib: 40 * u, gap: 16, progress: wk.seg(k('body'), 0, 0.75), seed: 100 });
        M.fill(ctx, G.band, { u, color: C.teal, angle: 0.08, nib: 30 * u, alpha: 0.7, progress: wk.seg(k('body'), 0.65, 1), seed: 101 });
        ctx.restore();
      }
      // 车身侧面（暗面）：竖一遍、斜一遍；车顶檐口与底盘用灰
      if (k('side') > 0) {
        ctx.save();
        M.keepOut(ctx, [G.port]);
        M.fill(ctx, G.end, { u, color: C.teal, angle: Math.PI / 2, nib: 36 * u, progress: wk.seg(k('side'), 0, 0.5), seed: 110 });
        M.fill(ctx, G.end, { u, color: C.teal, angle: 1.05, nib: 36 * u, alpha: 0.62, progress: wk.seg(k('side'), 0.35, 0.85), seed: 111 });
        ctx.restore();
        M.fill(ctx, G.roofF, { u, color: C.g5, angle: 0, nib: 26 * u, alpha: 0.7, progress: wk.seg(k('side'), 0.6, 0.9), seed: 112 });
        M.fill(ctx, G.roofE, { u, color: C.g8, angle: 0, nib: 26 * u, alpha: 0.75, progress: wk.seg(k('side'), 0.7, 1), seed: 113 });
        M.fill(ctx, G.port, { u, color: C.sky, angle: -0.8, nib: 18 * u, gap: 6, progress: wk.seg(k('side'), 0.8, 1), seed: 114 });
      }
      // 窗里：暖灰横着一遍，深处再压深灰；咖啡机留浅
      if (k('inside') > 0) {
        ctx.save();
        M.keepOut(ctx, [G.awning, G.valance, G.lamp, G.machine, ...G.cups.flatMap((c) => [c.body, c.lid])]);
        M.fill(ctx, G.window, { u, color: C.g5, angle: 0.02, nib: 34 * u, alpha: 0.85, progress: wk.seg(k('inside'), 0, 0.6), seed: 120 });
        M.fill(ctx, G.window, { u, color: C.g8, angle: 1.2, nib: 34 * u, alpha: 0.6, progress: wk.seg(k('inside'), 0.4, 0.9), seed: 121 });
        ctx.restore();
        M.fill(ctx, G.machine, { u, color: C.g2, angle: Math.PI / 2, nib: 24 * u, progress: wk.seg(k('inside'), 0.6, 0.9), seed: 122 });
        M.fill(ctx, G.lamp, { u, color: C.yellow, angle: 0, nib: 20 * u, progress: wk.seg(k('inside'), 0.8, 1), seed: 123 });
      }
      // 吧台板：木色，立面两遍
      if (k('counter') > 0) {
        ctx.save();
        M.keepOut(ctx, G.cups.map((c) => c.body));
        M.fill(ctx, G.counterTop, { u, color: C.kraft, angle: 0.03, nib: 14 * u, alpha: 0.7, progress: wk.seg(k('counter'), 0, 0.6), seed: 130 });
        ctx.restore();
        M.fill(ctx, G.counterFront, { u, color: C.kraft, angle: 0.03, nib: 16 * u, progress: wk.seg(k('counter'), 0.3, 0.8), seed: 131 });
        M.fill(ctx, G.counterFront, { u, color: C.kraft, angle: 0.03, nib: 16 * u, alpha: 0.5, progress: wk.seg(k('counter'), 0.6, 1), seed: 132 });
        M.fill(ctx, G.counterSide, { u, color: C.g8, angle: 0.5, nib: 14 * u, alpha: 0.7, progress: wk.seg(k('counter'), 0.7, 1), seed: 133 });
      }
      // 纸杯：杯套木色（右半再压一遍），一只杯盖朱红
      if (k('cups') > 0) G.cups.forEach((c, i) => {
        const kk = seq(k('cups'), i, 3, 0.3);
        M.fill(ctx, c.sleeve, { u, color: C.kraft, angle: Math.PI / 2, nib: c.rt * 0.9, progress: wk.seg(kk, 0, 0.6), seed: 140 + i });
        M.fill(ctx, [[c.b[0], c.sleeve[0][1]], c.sleeve[1], c.sleeve[2], [c.b[0], c.sleeve[3][1]]], { u, color: C.kraft, angle: Math.PI / 2, nib: c.rt * 0.9, alpha: 0.5, progress: wk.seg(kk, 0.4, 0.9), seed: 143 + i });
        M.fill(ctx, [c.body[1], c.body[2], [c.b[0] + c.rt * 0.45, c.body[2][1]], [c.b[0] + c.rt * 0.3, c.b[1]]], { u, color: C.g2, angle: Math.PI / 2, nib: c.rt * 0.6, progress: wk.seg(kk, 0.5, 1), seed: 146 + i });
        if (i === 1) M.fill(ctx, c.lid, { u, color: C.red, angle: 0, nib: 14 * u, progress: wk.seg(kk, 0.6, 1), seed: 149 });
      });
      // 小黑板菜单：深灰两遍
      if (k('menu') > 0) {
        M.fill(ctx, G.menu, { u, color: C.g8, angle: Math.PI / 2, nib: 30 * u, alpha: 0.9, progress: wk.seg(k('menu'), 0, 0.45), seed: 150 });
        M.fill(ctx, G.menu, { u, color: C.g8, angle: 0.9, nib: 30 * u, alpha: 0.7, progress: wk.seg(k('menu'), 0.25, 0.6), seed: 151 });
      }
      // 车轮与底盘
      if (k('wheels') > 0) {
        G.wheels.forEach((w, i) => {
          ctx.save();
          M.keepOut(ctx, [w.hub]);
          M.fill(ctx, w.tire, { u, color: C.g8, angle: 0.7, nib: 26 * u, alpha: 0.85, progress: seq(k('wheels'), i, 2), seed: 160 + i });
          ctx.restore();
          M.fill(ctx, w.cap, { u, color: C.red, angle: 0, nib: 20 * u, progress: wk.seg(k('wheels'), 0.7, 1), seed: 163 + i });
        });
        ctx.save();
        M.keepOut(ctx, G.wheels.map((w) => w.tire));
        M.fill(ctx, G.chassis, { u, color: C.g8, angle: 0.06, nib: 22 * u, alpha: 0.7, progress: wk.seg(k('wheels'), 0.3, 0.9), seed: 166 });
        ctx.restore();
      }
      // 立牌：牌面黄，侧面灰
      if (k('board') > 0) {
        M.fill(ctx, G.board.face, { u, color: C.yellow, angle: Math.PI / 2, nib: 30 * u, gap: 8, progress: wk.seg(k('board'), 0, 0.7), seed: 170 });
        M.fill(ctx, G.board.back, { u, color: C.g5, angle: Math.PI / 2, nib: 20 * u, progress: wk.seg(k('board'), 0.5, 1), seed: 171 });
      }

      // ── 铅笔辅助线：地平线与两组透视线 ──
      const kg = k('guide');
      if (kg > 0) {
        M.guide(ctx, [0.04 * W, P(0, 1.55, 0)[1]], [0.96 * W, P(0, 1.55, 0)[1]], { u, progress: wk.seg(kg, 0, 0.4), seed: 1 });
        [[P(-2.4, 0.55, 0), P(2.3, 0.55, 0)], [P(-2.4, 2.35, 0), P(2.3, 2.35, 0)], [P(1.6, 2.35, -0.6), P(1.6, 2.35, 3)], [P(1.6, 0.55, -0.6), P(1.6, 0.55, 3)], [P(1.6, 0.2, 0), P(1.6, 2.9, 0)]]
          .forEach((g, i) => M.guide(ctx, g[0], g[1], { u, over: 14, progress: seq(wk.seg(kg, 0.25, 1), i, 5), seed: 2 + i }));
      }

      // ── 针管笔线稿 ──
      const kl = k('line');
      if (kl > 0) {
        const L = (i, n = 30) => seq(kl, i, n, 0.55); // 第 i 组线的进度
        const thin = 2.2 * u, hide = (polys, draw) => { ctx.save(); M.keepOut(ctx, polys); draw(); ctx.restore(); };
        // 车身大形：正面、侧面、车顶檐口
        hide(G.wheels.map((w) => w.fender), () => M.ink(ctx, G.front, { u, width: 4 * u, close: true, double: true, progress: L(0), seed: 200 }));
        M.ink(ctx, [G.end[0], G.end[1], G.end[2], G.end[3]], { u, width: 4 * u, double: true, progress: L(1), seed: 201 });
        M.ink(ctx, [G.roofF[0], G.roofF[1], G.roofE[1], G.roofE[2], G.roofF[2], G.roofF[3], G.roofF[0]], { u, progress: L(2), seed: 202 });
        M.ink(ctx, [G.roofF[1], G.roofF[2]], { u, progress: L(2), seed: 203 });
        // 窗与窗里
        hide([G.awning, G.valance, ...G.cups.flatMap((c) => [c.body, c.lid])], () => {
          M.ink(ctx, G.window, { u, close: true, progress: L(3), seed: 204 });
          M.ink(ctx, G.machine, { u, width: thin, close: true, over: 3, progress: L(9), seed: 205 });
          M.ink(ctx, G.machineTop, { u, width: thin, close: true, over: 3, progress: L(9), seed: 206 });
          M.ink(ctx, [P(-0.62, 1.52, 0.05), P(-0.36, 1.52, 0.05)], { u, width: thin, over: 2, progress: L(10), seed: 207 });
          M.ink(ctx, [P(-0.55, 1.52, 0.05), P(-0.55, 1.44, 0.05)], { u, width: thin, over: 2, progress: L(10), seed: 208 });
          M.ink(ctx, [P(-0.43, 1.52, 0.05), P(-0.43, 1.44, 0.05)], { u, width: thin, over: 2, progress: L(10), seed: 209 });
          M.ink(ctx, G.lampCord, { u, width: thin, over: 0, progress: L(11), seed: 215 });
          M.ink(ctx, G.lamp, { u, width: thin, close: true, over: 2, progress: L(11), seed: 216 });
        });
        // 遮阳篷：外形、条纹、燕尾边、撑杆
        M.ink(ctx, G.awning, { u, width: 3.6 * u, close: true, double: true, progress: L(4), seed: 220 });
        G.stripes.slice(1).forEach((q, i) => M.ink(ctx, [q[0], q[3]], { u, width: thin, over: 2, progress: L(5 + i * 0.15), seed: 221 + i }));
        G.scallops.forEach((q, i) => M.ink(ctx, [q[1], q[2], q[3], q[4], q[0]], { u, width: 2.6 * u, over: 2, progress: L(5.5 + i * 0.15), seed: 230 + i }));
        G.struts.forEach((q, i) => hide([G.counter], () => M.ink(ctx, q, { u, width: 2.6 * u, progress: L(6.5), seed: 240 + i })));
        // 吧台板、托架、纸杯
        hide(G.cups.map((c) => c.body), () => M.ink(ctx, G.counterTop, { u, close: true, progress: L(7), seed: 242 }));
        M.ink(ctx, [G.counterFront[1], G.counterFront[2], G.counterFront[3], G.counterFront[0]], { u, progress: L(7.4), seed: 243 });
        M.ink(ctx, [G.counterSide[3], G.counterSide[2]], { u, over: 2, progress: L(7.6), seed: 244 });
        G.brackets.forEach((b, i) => M.ink(ctx, b, { u, width: thin, over: 3, progress: L(8), seed: 245 + i }));
        G.cups.forEach((c, i) => {
          const kc = L(12 + i * 0.6);
          M.ink(ctx, c.body, { u, width: 2.8 * u, close: true, over: 3, progress: wk.seg(kc, 0, 0.6), seed: 250 + i });
          M.ink(ctx, c.lid, { u, width: 2.6 * u, close: true, over: 2, progress: wk.seg(kc, 0.4, 0.9), seed: 253 + i });
          M.ink(ctx, [c.sleeve[0], c.sleeve[1]], { u, width: thin, over: 0, progress: wk.seg(kc, 0.7, 1), seed: 256 + i });
          M.ink(ctx, [c.sleeve[3], c.sleeve[2]], { u, width: thin, over: 0, progress: wk.seg(kc, 0.7, 1), seed: 259 + i });
        });
        // 菜单牌、腰线、圆徽、侧门与圆窗
        M.ink(ctx, G.menu, { u, close: true, double: true, progress: L(14), seed: 262 });
        hide(G.wheels.map((w) => w.fender), () => M.ink(ctx, [G.band[0], G.band[1]], { u, width: thin, progress: L(15), seed: 263 }));
        M.ink(ctx, [...G.emblem, G.emblem[0], G.emblem[1]], { u, width: 2.6 * u, curve: true, progress: L(15.5), seed: 264 });
        const e = P(-0.2, 1.02, 0), ek = G.px(-0.2);
        M.ink(ctx, [[e[0] - 0.075 * ek, e[1] - 0.05 * ek], [e[0] - 0.055 * ek, e[1] + 0.085 * ek], [e[0] + 0.055 * ek, e[1] + 0.085 * ek], [e[0] + 0.075 * ek, e[1] - 0.05 * ek]], { u, width: thin, close: true, over: 2, progress: L(16), seed: 265 });
        M.ink(ctx, G.door, { u, close: true, progress: L(17), seed: 266 });
        M.ink(ctx, [...G.port, G.port[0], G.port[1]], { u, width: 2.6 * u, curve: true, progress: L(17.5), seed: 267 });
        M.ink(ctx, [P(1.6, 1.25, 1.2), P(1.6, 1.38, 1.2)], { u, width: 4 * u, over: 0, progress: L(18), seed: 268 });
        // 车轮、支腿、底盘
        G.wheels.forEach((w, i) => {
          const kw = L(19 + i);
          M.ink(ctx, [...w.tire, w.tire[0], w.tire[1], w.tire[2]], { u, width: 4 * u, curve: true, progress: wk.seg(kw, 0, 0.5), seed: 270 + i });
          M.ink(ctx, [...w.hub, w.hub[0], w.hub[1]], { u, width: 2.6 * u, curve: true, progress: wk.seg(kw, 0.35, 0.75), seed: 272 + i });
          M.ink(ctx, [...w.cap, w.cap[0]], { u, width: thin, curve: true, progress: wk.seg(kw, 0.6, 0.9), seed: 274 + i });
          M.ink(ctx, w.fender.slice(0, 13).reverse(), { u, width: 3 * u, curve: true, progress: wk.seg(kw, 0.5, 1), seed: 276 + i });
        });
        hide(G.wheels.map((w) => w.tire), () => M.ink(ctx, [G.chassis[3], G.chassis[2], G.chassis[1]], { u, width: 2.6 * u, progress: L(21), seed: 278 }));
        M.ink(ctx, G.leg, { u, progress: L(21.5), seed: 279 });
        M.ink(ctx, G.foot, { u, progress: L(21.8), seed: 280 });
        // 车顶招牌
        G.posts.forEach((p, i) => M.ink(ctx, p, { u, over: 0, progress: L(22), seed: 281 + i }));
        M.ink(ctx, G.sign, { u, width: 3.6 * u, close: true, double: true, progress: L(22.5), seed: 283 });
        // 地面：路缘、地砖缝；街角的房子；立牌
        hide([G.silhouette, G.board.face], () => {
          M.ink(ctx, G.curbs[0], { u, width: 2.6 * u, over: 0, progress: L(24), seed: 284 });
          M.ink(ctx, G.curbs[1], { u, width: thin, over: 0, progress: L(24.5), seed: 285 });
          G.tiles.forEach((t, i) => M.ink(ctx, t, { u, width: thin, over: 4, progress: L(25 + i * 0.2), seed: 286 + i }));
        });
        const Hs = G.house;
        M.ink(ctx, Hs.edge, { u, width: 2.6 * u, over: 0, progress: L(26), seed: 292 });
        M.ink(ctx, Hs.base, { u, width: thin, progress: L(26.4), seed: 293 });
        M.ink(ctx, Hs.side, { u, width: thin, over: 0, progress: L(26.4), seed: 294 });
        M.ink(ctx, Hs.doorway, { u, width: 2.6 * u, progress: L(27), seed: 295 });
        M.ink(ctx, Hs.lintel, { u, width: thin, progress: L(27.4), seed: 296 });
        M.ink(ctx, Hs.win, { u, width: thin, close: true, progress: L(27.8), seed: 297 });
        M.ink(ctx, G.board.face, { u, close: true, progress: L(28.4), seed: 298 });
        M.ink(ctx, G.board.back, { u, width: 2.6 * u, progress: L(29), seed: 299 });
      }
      // 车顶招牌上的字（针管笔写的）
      if (k('lettering') > 0) {
        M.write(ctx, '咖啡', { x: G.signMid[0], y: G.signMid[1], size: 0.4 * G.px(0, 0.12), bold: 0.07, align: 'center', rotate: G.signRot, progress: k('lettering') });
        M.write(ctx, '营业中', { x: G.board.mid[0], y: G.board.mid[1], size: 0.2 * G.board.k, bold: 0.04, align: 'center', rotate: 0.03, progress: wk.seg(k('lettering'), 0.5, 1) });
      }
      // 树干与树杈的线
      if (k('treeLine') > 0) {
        const T = G.tree, kt = k('treeLine');
        M.ink(ctx, [T.trunk[0], T.trunk[1]], { u, width: 2.8 * u, progress: wk.seg(kt, 0, 0.3), seed: 300 });
        M.ink(ctx, [T.trunk[3], T.trunk[2]], { u, width: 2.8 * u, progress: wk.seg(kt, 0.1, 0.4), seed: 301 });
        M.ink(ctx, T.fork, { u, width: 2.4 * u, progress: wk.seg(kt, 0.3, 0.5), seed: 302 });
        M.ink(ctx, T.fork2, { u, width: 2.4 * u, progress: wk.seg(kt, 0.35, 0.55), seed: 303 });
        M.ink(ctx, [[T.base[0] - 0.5 * T.k, T.base[1] + 2 * u], [T.base[0] + 0.6 * T.k, T.base[1] + 4 * u]], { u, width: 2.2 * u, progress: wk.seg(kt, 0.4, 0.6), seed: 304 });
      }
      // 咖啡的热气
      if (k('steam') > 0) G.cups.forEach((c, i) => c.steam.forEach((sp, j) => M.ink(ctx, sp, { u, width: 2.2 * u, curve: true, progress: seq(k('steam'), i * 2 + j, 6), seed: 310 + i * 2 + j })));

      // ── 白色高光笔 ──
      if (k('menu') > 0.55) {
        const m = k('menu'), mk = G.px(1.27), c0 = P(1.27, 1.9, 0);
        M.write(ctx, '咖啡', { x: c0[0], y: c0[1], size: 0.16 * mk, color: C.white, bold: 0.03, align: 'center', rotate: -0.03, progress: wk.seg(m, 0.55, 0.8) });
        [[1.78, 0.26], [1.68, 0.2], [1.58, 0.24], [1.48, 0.16]].forEach(([y, w], i) => M.gel(ctx, [P(1.14, y, 0), P(1.14 + w * 0.5, y + 0.008, 0), P(1.14 + w, y, 0)], { u, width: 3 * u, progress: seq(wk.seg(m, 0.72, 1), i, 4) }));
        M.dots(ctx, [1.78, 1.68, 1.58].map((y) => [...P(1.42, y, 0), 0.8]), { u, progress: wk.seg(m, 0.85, 1) });
      }
      if (k('gel1') > 0) {
        const g1 = k('gel1');
        G.cups.forEach((c, i) => M.gel(ctx, [[c.b[0] - c.rt * 0.5, c.b[1] - c.hh * 0.9], [c.b[0] - c.rt * 0.42, c.b[1] - c.hh * 0.35]], { u, width: 4 * u, progress: seq(g1, i, 4) }));
        M.dots(ctx, [[...P(-0.62, 1.7, 0.05), 1], [...P(0.52, 1.8, 0.05), 1.2], [...P(0.3, 1.99, 0.05), 0.8], [...P(0.95, 1.31, -0.3), 0.9]], { u, progress: wk.seg(g1, 0.5, 1) });
      }
      if (k('gel2') > 0) {
        const g2 = k('gel2');
        M.gel(ctx, [P(-1.35, 1.25, 0), P(-1.2, 0.9, 0)], { u, width: 6 * u, progress: wk.seg(g2, 0, 0.3) });
        M.gel(ctx, [P(-1.27, 1.22, 0), P(-1.17, 0.98, 0)], { u, width: 3.5 * u, progress: wk.seg(g2, 0.15, 0.4) });
        M.gel(ctx, [P(1.6, 2.2, 0.03), P(1.6, 0.9, 0.03)], { u, width: 3.5 * u, progress: wk.seg(g2, 0.3, 0.6) });
        M.gel(ctx, [P(-1.1, 2.28, -0.03), P(0.9, 2.28, -0.03)], { u, width: 3 * u, progress: wk.seg(g2, 0.4, 0.75) });
        M.dots(ctx, [...G.wheels.map((w) => [w.c[0] - w.r * 0.62, w.c[1] - w.r * 0.62, 1.1]), [...P(1.6, 1.7, 0.83), 1], [...P(0.55, 1.76, 0.05), 1.2], [...P(-1.52, 2.28, 0), 1]], { u, progress: wk.seg(g2, 0.6, 1) });
      }

      // ── 落款 ──
      if (k('caption') > 0) {
        M.write(ctx, '街角咖啡车', { x: 0.945 * W, y: 0.925 * H, size: 60 * u, align: 'right', progress: wk.seg(k('caption'), 0, 0.7) });
        M.write(ctx, '马克笔速写 · 示意', { x: 0.945 * W, y: 0.968 * H, size: 30 * u, color: '#7C7C84', align: 'right', progress: wk.seg(k('caption'), 0.5, 1) });
        M.ink(ctx, [[0.775 * W, 0.94 * H], [0.95 * W, 0.936 * H]], { u, width: 2.4 * u, color: C.red, over: 6, progress: wk.seg(k('caption'), 0.6, 0.9), seed: 330 });
      }
      ctx.restore();
    },
  };
})();

// 全片同一幅版画《渡口》：河岸、栈桥、松树、小舟、远山、夕阳与云带。各镜只传「印到哪一步」与取景。
// 图层顺序：远景色版 → 远景墨线 → 云带（纸色遮住远景）→ 近景色版 → 水纹 → 近景墨线 → 浪沫 → 题签与印章。
(function () {
  const K = wk.ukiyo, P = K.palette, C = wk.c2d;
  const REG = { loess: [2, -1], ochre: [-1.5, 1.5], pink: [1, 2], indigo: [-2, -1], prussian: [1.5, 1], vermilion: [-1, -2] };
  const cache = new Map();

  // 不随时间变化的形体（按画面尺寸缓存）
  function geo(s) {
    const key = `${s.W}x${s.H}`;
    if (cache.has(key)) return cache.get(key);
    const W = s.W, H = s.H, u = s.u, hy = 0.58 * H, cv = K.curve;
    const g = { hy };
    g.far = K.range({ x0: 0.36 * W, x1: 1.04 * W, base: hy, amp: 40 * u, peaks: [[0.3, 200 * u, 0.1], [0.62, 140 * u, 0.09]], seed: 4 });
    g.near = K.range({ x0: 0.5 * W, x1: 1.04 * W, base: hy, amp: 26 * u, peaks: [[0.4, 95 * u, 0.14], [0.86, 60 * u, 0.1]], seed: 7 });
    g.sun = [0.685 * W, 0.45 * H, 78 * u];
    g.bar = cv([[-0.02 * W, hy - 10 * u], [0.1 * W, hy - 22 * u], [0.24 * W, hy - 15 * u], [0.4 * W, hy - 3 * u], [0.43 * W, hy + 4 * u], [-0.02 * W, hy + 8 * u]], true, 4);
    const rr = wk.rng(9);
    g.reeds = Array.from({ length: 34 }, (_, i) => { const x = 0.01 * W + i * 0.0118 * W, y = hy - 12 * u - 9 * u * Math.sin(i * 0.35); const h = rr.range(8, 18) * u; return [[x, y + 6 * u], [x + rr.range(-3, 3) * u, y - h]]; });
    // 近岸：左下角的土坡
    g.bank = cv([[-0.02 * W, 0.7 * H], [0.08 * W, 0.69 * H], [0.17 * W, 0.735 * H], [0.25 * W, 0.83 * H], [0.31 * W, 0.94 * H], [0.34 * W, 1.03 * H], [-0.02 * W, 1.03 * H]], true, 4);
    g.tufts = [];
    for (let i = 0; i < 9; i++) {
      const x = 0.01 * W + i * 0.028 * W, y = 0.69 * H + (i > 5 ? (i - 5) * 0.018 * H : 0) + 4 * u;
      for (let j = -2; j <= 2; j++) g.tufts.push(cv([[x, y], [x + j * 5 * u, y - 14 * u], [x + j * 9 * u, y - (18 + 3 * (2 - Math.abs(j))) * u]], false, 3));
    }
    // 栈桥：桥面与桥桩
    const dk = (x) => 0.746 * H - (x - 0.12 * W) * 0.03;
    g.deck = [[0.12 * W, dk(0.12 * W)], [0.37 * W, dk(0.37 * W)], [0.37 * W, dk(0.37 * W) + 14 * u], [0.12 * W, dk(0.12 * W) + 14 * u]];
    g.posts = [0.17, 0.23, 0.29, 0.35].map((f) => { const x = f * W, y = dk(x) + 14 * u; return [[x - 5 * u, y], [x + 5 * u, y], [x + 5 * u, y + 48 * u], [x - 5 * u, y + 48 * u]]; });
    const px = 0.366 * W;
    g.mooring = [[px - 7 * u, dk(px) - 62 * u], [px + 7 * u, dk(px) - 62 * u], [px + 7 * u, dk(px) + 70 * u], [px - 7 * u, dk(px) + 70 * u]];
    // 松：弯曲的树干与三层平顶的松针团
    const spine = [[0.06 * W, 0.72 * H], [0.085 * W, 0.6 * H], [0.08 * W, 0.47 * H], [0.11 * W, 0.36 * H], [0.16 * W, 0.27 * H], [0.22 * W, 0.2 * H]];
    const sp = cv(spine, false, 6), L = [], R = [];
    sp.forEach((p, i) => {
      const q = sp[Math.min(sp.length - 1, i + 1)], o = sp[Math.max(0, i - 1)], dx = q[0] - o[0], dy = q[1] - o[1], d = Math.hypot(dx, dy) || 1;
      const w = (26 - 18 * (i / sp.length)) * u;
      L.push([p[0] - (dy / d) * w, p[1] + (dx / d) * w]);
      R.push([p[0] + (dy / d) * w, p[1] - (dx / d) * w]);
    });
    g.trunk = [...L, ...R.reverse()];
    g.branches = [
      cv([[0.1 * W, 0.4 * H], [0.06 * W, 0.36 * H], [0.03 * W, 0.35 * H]], false, 4),
      cv([[0.14 * W, 0.3 * H], [0.19 * W, 0.31 * H], [0.27 * W, 0.305 * H]], false, 4),
    ];
    const pad = (cx, cy, w, h, seed) => {
      const r = wk.rng(seed), pts = [];
      for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI; pts.push([cx + Math.cos(a) * w / 2, cy + Math.sin(a) * h * r.range(0.85, 1.15)]); }
      for (let i = 1; i < 6; i++) { const x = cx + w / 2 - (i / 6) * w; pts.push([x + w / 12, cy + h * 0.32]); pts.push([x, cy + h * 0.12]); }
      return cv(pts, true, 3);
    };
    g.pads = [pad(0.225 * W, 0.19 * H, 300 * u, 62 * u, 1), pad(0.11 * W, 0.305 * H, 230 * u, 54 * u, 2), pad(0.275 * W, 0.3 * H, 190 * u, 46 * u, 3), pad(0.035 * W, 0.345 * H, 150 * u, 42 * u, 4)];
    g.needles = [];
    g.pads.forEach((pd) => {
      let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      pd.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
      for (let x = x0 + 18 * u; x < x1 - 14 * u; x += 22 * u) {
        const cy = (y0 + y1) / 2;
        g.needles.push([[x - 8 * u, cy + 4 * u], [x, cy - 8 * u], [x + 8 * u, cy + 4 * u]]);
      }
    });
    cache.set(key, g);
    return g;
  }

  // 小舟（随水轻轻起伏）：船体、乘客、船夫、篙、货包；坐标相对船中心（水线）
  function boat(s) {
    const u = s.u, bx = 0.53 * s.W, by = 0.715 * s.H + 3 * u * Math.sin(s.gt * 1.6), rot = 0.012 * Math.sin(s.gt * 1.6 + 0.6);
    const M = (pts) => pts.map(([x, y]) => [bx + (x * Math.cos(rot) - y * Math.sin(rot)) * u, by + (x * Math.sin(rot) + y * Math.cos(rot)) * u]);
    const cv = (pts, close) => K.curve(M(pts), close, 3);
    return {
      bx, by,
      hull: cv([[-232, -36], [-200, -4], [-80, 10], [80, 9], [200, -6], [246, -54], [180, -42], [0, -22], [-180, -30]], true),
      inner: cv([[-222, -34], [-180, -30], [0, -22], [180, -42], [236, -52], [170, -48], [0, -34], [-170, -40]], true),
      gunwale: cv([[-226, -33], [0, -21], [190, -40], [244, -53]], false),
      robe: cv([[-168, -146], [-140, -146], [-128, -90], [-122, -36], [-178, -36], [-174, -92]], true),
      head: [M([[-154, -160]])[0], 12 * u],
      hat: cv([[-196, -164], [-154, -192], [-112, -164], [-154, -170]], true),
      pole: cv([[-226, -262], [-150, -118], [-74, 40]], false),
      arm: cv([[-160, -132], [-150, -118], [-140, -112]], false),
      rider: cv([[-12, -36], [-6, -78], [22, -94], [48, -78], [56, -36]], true),
      riderHead: [M([[22, -104]])[0], 11 * u],
      hair: cv([[10, -108], [22, -118], [34, -108], [22, -104]], true),
      sash: cv([[0, -60], [48, -60], [50, -52], [-2, -52]], true),
      bundle: cv([[92, -34], [96, -62], [140, -66], [150, -40]], true),
      rope: [cv([[104, -36], [110, -64]], false), cv([[128, -38], [132, -66]], false)],
    };
  }

  wk.film = {
    views(s) {
      const b = boat(s);
      return {
        full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 },
        mid: { cx: 0.47 * s.W, cy: 0.5 * s.H, zoom: 1.3 },
        close: { cx: b.bx + 250 * s.u, cy: 0.7 * s.H - 60 * s.u, zoom: 2.5 },
      };
    },
    /** st: { ink, ripple, plates: { loess, ochre, pink, indigo, vermilion, prussian }, cloud, title, seal } */
    scene(ctx, s, v, st) {
      const W = s.W, H = s.H, u = s.u, g = geo(s), b = boat(s), pl = st.plates || {}, hy = g.hy;
      const ink = st.ink ?? 1, path = K.path;
      const plate = (name, draw, dir) => K.plate(ctx, s, v, { color: P[name], k: pl[name] ?? 0, reg: REG[name], dir: dir || 'x' }, draw);
      const fillPts = (x, pts) => { path(x, pts); x.fill(); };
      const slide = 0.82 * W * wk.ease.sineInOut(wk.clamp(st.cloud ?? 0));
      const bandA = K.cloudBand({ x: 0.3 * W + slide, y: 0.47 * H, w: 0.86 * W, h: 0.1 * H, tiers: [[0.1, 0.78, 0.9], [0.28, 0.5, 1.75]] });
      const bandB = K.cloudBand({ x: 0.36 * W + 10 * u * s.gt, y: 0.15 * H, w: 0.36 * W, h: 0.05 * H, tiers: [[0.2, 0.45, 0.8]] });
      const crest = K.crest({ x: b.bx + 275 * u, y: b.by + 6 * u, size: 92 * u, phase: s.gt * 0.55, dir: 1 });
      const wake = K.crest({ x: b.bx - 250 * u, y: b.by + 4 * u, size: 34 * u, phase: s.gt * 0.55 + 0.4, dir: -1, curl: 0.8 });

      ctx.save();
      K.view(ctx, s, v);
      K.paper(ctx, s);
      ctx.restore();
      // —— 远景色版 ——
      plate('prussian', (x) => K.bokashi(x, -0.1 * W, -0.1 * H, 1.2 * W, 0.46 * H, P.prussian, 'down', 0.95), 'y');
      plate('pink', (x) => K.bokashi(x, -0.1 * W, 0.26 * H, 1.2 * W, hy - 0.26 * H, P.pink, 'up', 0.85));
      plate('vermilion', (x) => {
        x.beginPath(); x.arc(g.sun[0], g.sun[1], g.sun[2], 0, Math.PI * 2); x.fill();
        x.globalCompositeOperation = 'destination-out'; fillPts(x, g.near); x.fillRect(-W, hy, 3 * W, H);
      });
      plate('indigo', (x) => { x.save(); path(x, g.far); x.clip(); K.bokashi(x, 0, hy - 270 * u, 1.1 * W, 270 * u, P.indigo, 'down', 1); x.restore(); });
      plate('prussian', (x) => { x.save(); path(x, g.near); x.clip(); K.bokashi(x, 0, hy - 140 * u, 1.1 * W, 140 * u, P.prussian, 'down', 0.95); x.restore(); }, 'y');
      plate('loess', (x) => fillPts(x, g.bar));
      // —— 远景墨线 ——
      ctx.save();
      K.view(ctx, s, v);
      K.keyline(ctx, [{ pts: g.far.slice(0, -2) }, { pts: g.near.slice(0, -2) }, { pts: g.bar.slice(0, Math.floor(g.bar.length * 0.62)) }, ...g.reeds.map((p) => ({ pts: p, w: 1.6 * u }))], { k: wk.seg(ink, 0.62, 0.8), width: 2 * u });
      // —— 云带：墨线勾边、纸色遮住远景，再上一层淡色 ——
      K.drawBand(ctx, s, bandA, { k: wk.seg(ink, 0.8, 1) });
      K.drawBand(ctx, s, bandB, { k: wk.seg(ink, 0.8, 1) });
      ctx.restore();
      const tint = (x, caps, y0, h, color, amt) => { x.save(); K.union(x, caps); x.clip(); K.bokashi(x, -W, y0, 4 * W, h, color, 'up', amt); x.restore(); };
      plate('loess', (x) => tint(x, bandA, 0.3 * H, 0.27 * H, P.loess, 0.5));
      plate('pink', (x) => tint(x, bandB, 0.11 * H, 0.09 * H, P.pink, 0.75));
      // —— 近景让出纸面：近景形体先用和纸本色盖住远景与云带（版画分版，各色不在形体里互相透出） ——
      ctx.save();
      K.view(ctx, s, v);
      K.union(ctx, [g.bank, g.trunk, ...g.pads, g.deck, ...g.posts, g.mooring, b.hull, b.inner, b.robe, b.hat, b.rider, b.bundle]);
      ctx.clip();
      K.paper(ctx, s);
      ctx.restore();
      // —— 近景色版 ——
      plate('prussian', (x) => { K.bokashi(x, -0.1 * W, hy, 1.2 * W, H - hy + 0.1 * H, P.prussian, 'up', 0.95); K.bokashi(x, -0.1 * W, hy, 1.2 * W, 46 * u, P.prussian, 'down', 0.55); fillPts(x, crest.body); fillPts(x, wake.body); }, 'y');
      plate('loess', (x) => { fillPts(x, g.bank); fillPts(x, b.inner); fillPts(x, b.hat); fillPts(x, b.bundle); });
      plate('ochre', (x) => {
        x.save(); path(x, g.bank); x.clip(); K.bokashi(x, 0, 0.68 * H, 0.4 * W, 0.12 * H, P.ochre, 'down', 0.8); x.restore();
        fillPts(x, g.deck); g.posts.forEach((p) => fillPts(x, p)); fillPts(x, g.mooring); fillPts(x, g.trunk); fillPts(x, b.hull);
        x.lineWidth = 6 * u; g.branches.forEach((br) => { path(x, br, false); x.stroke(); });
      });
      plate('indigo', (x) => { g.pads.forEach((pd) => fillPts(x, pd)); fillPts(x, b.robe); });
      plate('vermilion', (x) => { fillPts(x, b.rider); });
      plate('pink', (x) => { fillPts(x, b.sash); x.beginPath(); x.arc(b.head[0][0], b.head[0][1], b.head[1], 0, 7); x.arc(b.riderHead[0][0], b.riderHead[0][1], b.riderHead[1], 0, 7); x.fill(); });
      // —— 水纹、近景墨线、浪沫 ——
      ctx.save();
      K.view(ctx, s, v);
      K.ripples(ctx, { x0: -0.05 * W, x1: 1.05 * W, y0: hy + 14 * u, y1: H + 20 * u, rows: 15, t: s.gt, width: 1.6 * u, color: P.prussian, alpha: 0.7, k: st.ripple ?? 1, u });
      const lines = [
        { pts: g.bank.slice(0, Math.floor(g.bank.length * 0.7)) },
        ...g.tufts.map((p) => ({ pts: p, w: 1.6 * u })),
        { pts: g.deck, close: true }, ...g.posts.map((p) => ({ pts: p, close: true })), { pts: g.mooring, close: true },
        { pts: g.trunk, close: true }, ...g.branches.map((p) => ({ pts: p })),
        ...g.pads.map((p) => ({ pts: p, close: true })), ...g.needles.map((p) => ({ pts: p, w: 1.5 * u })),
        { pts: b.hull, close: true }, { pts: b.gunwale }, { pts: b.bundle, close: true }, ...b.rope.map((p) => ({ pts: p, w: 1.6 * u })),
        { pts: b.robe, close: true }, { pts: b.arm }, { pts: b.hat, close: true }, { pts: b.pole, w: 4 * u },
        { pts: b.rider, close: true }, { pts: b.sash, close: true }, { pts: b.hair, close: true },
        { pts: crest.body, close: true }, { pts: wake.body, close: true },
      ];
      K.keyline(ctx, lines, { k: wk.seg(ink, 0, 0.62), width: 2.6 * u });
      const headK = wk.seg(ink, 0.5, 0.62);
      if (headK > 0) {
        ctx.strokeStyle = P.ink; ctx.lineWidth = 2.2 * u;
        for (const [c, r] of [b.head, b.riderHead]) { ctx.beginPath(); ctx.arc(c[0], c[1], r, 0, Math.PI * 2 * headK); ctx.stroke(); }
        ctx.fillStyle = P.ink; ctx.globalAlpha = headK; path(ctx, b.hair); ctx.fill(); ctx.globalAlpha = 1;
      }
      // 浪身里的白色流线、浪沫爪与飞沫：纸色（和纸本色）压在浪身上，墨线勾边
      const clawK = wk.seg(ink, 0.55, 0.62);
      if (clawK > 0) {
        ctx.save(); path(ctx, crest.body); ctx.clip();
        ctx.strokeStyle = P.paper; ctx.lineCap = 'round'; ctx.globalAlpha = clawK;
        crest.lines.forEach((ln, i) => { ctx.lineWidth = (3.4 - i * 0.7) * u; path(ctx, ln, false); ctx.stroke(); });
        ctx.restore();
        ctx.save(); ctx.globalAlpha = clawK; ctx.lineWidth = 1.4 * u; ctx.strokeStyle = P.ink;
        for (const [x, y, r] of crest.spray) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = P.paper; ctx.fill(); ctx.stroke(); }
        ctx.restore();
        for (const cl of [...crest.claws, ...wake.claws.slice(0, 4)]) { ctx.save(); path(ctx, cl); ctx.clip(); K.paper(ctx, s); ctx.restore(); }
        K.keyline(ctx, [...crest.claws, ...wake.claws.slice(0, 4)].map((p) => ({ pts: p, close: true })), { k: clawK, width: 1.8 * u });
      }
      ctx.restore();
      // —— 题签与印章（不随取景缩放的画面右上角） ——
      ctx.save();
      K.view(ctx, s, v);
      K.cartouche(ctx, { x: 0.875 * W, y: 0.07 * H, w: 96 * u, h: 300 * u, title: '渡口夕照', size: 56 * u, tint: P.pink, progress: st.title ?? 0, u });
      C.seal(ctx, { x: 0.875 * W + 48 * u, y: 0.07 * H + 370 * u, size: 68 * u, text: '水云', progress: st.seal ?? 0, seed: 6, rotate: 0.02 });
      ctx.restore();
      K.finish(ctx, s);
    },
  };
})();

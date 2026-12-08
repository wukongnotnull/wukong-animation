// 全片同一张图版：图一怀表（表壳、表盘、表冠、提环、表链），图二机芯（条盒、轮系、擒纵轮、摆轮），边框、图号与图注。
// 各镜只传取景和「雕到哪一步」；指针、齿轮与摆轮按全片时间走。
(function () {
  const E = wk.engrave, L = wk.line, P = E.palette, LT = E.light, TAU = Math.PI * 2;
  const memo = {};
  const rot = (pts, cx, cy, a) => { const c = Math.cos(a), s = Math.sin(a); return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); };
  const clipOut = (g, ...polys) => { const p = E.path(...polys); p.rect(-1e5, -1e5, 2e5, 2e5); g.clip(p, 'evenodd'); };
  const ROMAN = ['XII', 'I', 'II', 'III', 'IIII', 'V', '', 'VII', 'VIII', 'IX', 'X', 'XI'];

  function build(s) {
    const key = `${s.W}x${s.H}`;
    if (memo[key]) return memo[key];
    const W = s.W, H = s.H, u = s.u, B = { u };
    B.mark = [0.035 * W, 0.045 * H, 0.93 * W, 0.91 * H];
    B.frame = [0.065 * W, 0.09 * H, 0.87 * W, 0.74 * H];

    // —— 图一：怀表 ——
    const cx = 0.32 * W, cy = 0.5 * H, R = 0.245 * H, w = (B.w = { cx, cy, R });
    w.caseOut = E.circle(cx, cy, R, 140);
    w.groove = E.circle(cx, cy, 0.93 * R, 130);
    w.bezelIn = E.circle(cx, cy, 0.86 * R, 120);
    const tb = E.torusTone(cx, cy, 0.86 * R, 0.93 * R), tc = E.torusTone(cx, cy, 0.93 * R, R);
    w.ringTone = (x, y) => (Math.hypot(x - cx, y - cy) < 0.93 * R ? tb(x, y) : tc(x, y));
    w.ringLines = [E.rings(cx, cy, 0.868 * R, 0.995 * R, 3.3 * u), E.radial(cx, cy, 0.86 * R, R, 280)];
    // 表盘：白珐琅，几乎留白；表圈在左上投下一弯影，右下略暗
    const sub = (w.sub = { x: cx, y: cy + 0.44 * R, r: 0.2 * R });
    w.dialTone = (x, y) => {
      const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy) || 1, f = ((dx / r) * LT[0] + (dy / r) * LT[1]) / 0.81;
      if (Math.hypot(x - sub.x, y - sub.y) < sub.r) return 0;
      return 0.66 * wk.smoothstep(0.62 * R, 0.86 * R, r) * Math.max(0, f) + 0.2 * wk.smoothstep(0.1 * R, 0.86 * R, r) * Math.max(0, -f);
    };
    w.dialLines = [E.parallel(cx - R, cy - R, 2 * R, 2 * R, 0, 4.2 * u), E.parallel(cx - R, cy - R, 2 * R, 2 * R, 1.05, 4.6 * u)];
    w.subTone = (x, y) => { const dx = x - sub.x, dy = y - sub.y, r = Math.hypot(dx, dy) || 1; return 0.12 + 0.6 * wk.smoothstep(0.45 * sub.r, sub.r, r) * Math.max(0, ((dx / r) * LT[0] + (dy / r) * LT[1]) / 0.81); };
    w.subLines = [E.rings(sub.x, sub.y, 0.12 * sub.r, sub.r, 3.2 * u)];
    w.ticks = Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * TAU - Math.PI / 2; return { a, big: i % 5 === 0, p0: [cx + Math.cos(a) * 0.755 * R, cy + Math.sin(a) * 0.755 * R], p1: [cx + Math.cos(a) * 0.8 * R, cy + Math.sin(a) * 0.8 * R] }; });
    // 表冠、表颈、提环
    const ny0 = cy - 0.985 * R, ny1 = cy - 1.14 * R, ky = cy - 1.215 * R, kw = 0.14 * R, kh = 0.085 * R, by = cy - 1.37 * R;
    w.neck = [[cx - 0.095 * R, ny0], [cx - 0.07 * R, ny1], [cx + 0.07 * R, ny1], [cx + 0.095 * R, ny0]];
    w.neckLines = [E.bowed(cx - 0.1 * R, ny1, 0.2 * R, ny0 - ny1, 3.4 * u, 3 * u), E.parallel(cx - 0.1 * R, ny1, 0.2 * R, ny0 - ny1, Math.PI / 2, 4 * u)];
    w.neckTone = E.cylTone(cx - 0.095 * R, cx + 0.095 * R);
    w.crown = [[cx - kw, ky - kh * 0.6], [cx - kw * 0.86, ky - kh], [cx + kw * 0.86, ky - kh], [cx + kw, ky - kh * 0.6], [cx + kw, ky + kh * 0.6], [cx + kw * 0.86, ky + kh], [cx - kw * 0.86, ky + kh], [cx - kw, ky + kh * 0.6]];
    const ct = E.cylTone(cx - kw, cx + kw);
    w.crownTone = (x) => wk.clamp(ct(x) * 0.75 + 0.3 * (Math.sin(((x - cx) / (kw * 2)) * TAU * 7) > 0.2 ? 1 : 0));
    w.crownLines = [E.parallel(cx - kw, ky - kh, kw * 2, kh * 2, Math.PI / 2, 3.2 * u), E.parallel(cx - kw, ky - kh, kw * 2, kh * 2, 0, 4 * u)];
    w.bow = { x: cx, y: by, r0: 0.135 * R, r1: 0.2 * R };
    w.bowOut = E.circle(cx, by, 0.2 * R, 60);
    w.bowIn = E.circle(cx, by, 0.135 * R, 48);
    w.bowTone = E.torusTone(cx, by, 0.135 * R, 0.2 * R);
    w.bowLines = [E.rings(cx, by, 0.14 * R, 0.198 * R, 3 * u), E.radial(cx, by, 0.135 * R, 0.2 * R, 70)];
    // 表链：沿一条弯线排开的链环，正面的环与侧面的环相间
    const chain = wk.c2d.smoothPath([[-0.17, -1.46], [-0.5, -1.56], [-0.95, -1.45], [-1.36, -1.08], [-1.55, -0.5], [-1.5, 0.12], [-1.3, 0.66], [-1.02, 1.02]].map(([x, y]) => [cx + x * R, cy + y * R]), 0.108 * R).pts;
    w.links = chain.map(([x, y], i) => {
      const a = chain[Math.max(0, i - 1)], b = chain[Math.min(chain.length - 1, i + 1)], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), face = i % 2 === 0;
      const el = (ra, rb, n) => rot(E.circle(x, y, ra, n, rb), x, y, ang);
      return { face, out: el(0.08 * R, face ? 0.046 * R : 0.02 * R, 28), inn: face ? el(0.054 * R, 0.022 * R, 22) : null, mid: face ? rot(L.arcPts(x, y, 0.067 * R, 0.1, 2.6, 12, 0.034 * R), x, y, ang) : null };
    });
    const end = chain[chain.length - 1];
    w.bar = [[end[0] - 0.16 * R, end[1] + 0.03 * R], [end[0] + 0.1 * R, end[1] + 0.09 * R], [end[0] + 0.09 * R, end[1] + 0.125 * R], [end[0] - 0.17 * R, end[1] + 0.065 * R]];
    // 表落在纸上的影
    w.shadowTone = (x, y) => 0.52 * wk.smoothstep(1.3, 0.98, Math.hypot(x - cx - 0.14 * R, y - cy - 0.17 * R) / R);
    w.shadowLines = [E.parallel(cx - 1.2 * R, cy - 1.1 * R, 2.8 * R, 2.6 * R, 0, 5 * u)];
    // 指针：柳叶形，10 点 09 分
    const hand = (len, hw) => [[-0.16 * len, -hw], [0.5 * len, -hw * 0.75], [0.6 * len, -hw * 2.7], [0.8 * len, -hw * 1.3], [len, 0], [0.8 * len, hw * 1.3], [0.6 * len, hw * 2.7], [0.5 * len, hw * 0.75], [-0.16 * len, hw]].map(([x, y]) => [cx + x, cy + y]);
    w.hour = rot(hand(0.4 * R, 0.02 * R), cx, cy, ((10 + 9 / 60) / 12) * TAU - Math.PI / 2);
    w.minute = rot(hand(0.66 * R, 0.015 * R), cx, cy, (9 / 60) * TAU - Math.PI / 2);
    w.handLines = [E.parallel(cx - 0.7 * R, cy - 0.7 * R, 1.4 * R, 1.4 * R, 0.6, 2.3 * u)];

    // —— 图二：机芯 ——
    const mx = 0.715 * W, my = 0.47 * H, Rm = 0.24 * H, m = (B.m = { mx, my, Rm });
    m.plate = E.circle(mx, my, Rm, 140);
    m.plateIn = E.circle(mx, my, 0.955 * Rm, 130);
    const G = (x, y, r, z, th, spokes, speed) => ({ x: mx + x * Rm, y: my + y * Rm, r: r * Rm, z, th: th * Rm, spokes, speed });
    m.gears = [G(-0.4, 0.3, 0.4, 56, 0.032, 0, 0.07), G(0, 0, 0.3, 44, 0.03, 4, -0.18), G(0.36, -0.26, 0.23, 36, 0.028, 4, 0.42), G(0.1, -0.56, 0.18, 30, 0.026, 3, -0.9), G(-0.28, -0.52, 0.12, 15, 0.045, 3, 0)];
    m.gears.forEach((g) => {
      g.rin = g.r - g.th - 0.05 * Rm;
      g.hub = Math.max(0.05 * Rm, g.r * 0.26);
      g.disc = E.circle(g.x, g.y, g.r + 1.5 * u, 48);
      g.tone = E.discTone(g.x, g.y, g.r, 0.2, 0.34, 0.16);
      g.lines = [E.rings(g.x, g.y, g.hub * 0.5, g.r, 3.3 * u), E.radial(g.x, g.y, g.hub, g.r, Math.round(g.r / (2.2 * u)))];
      g.holeLines = [E.parallel(g.x - g.r, g.y - g.r, 2 * g.r, 2 * g.r, -0.75, 3.6 * u)];
      g.holes = [];
      for (let k = 0; k < g.spokes; k++) {
        const a0 = (k / g.spokes) * TAU + 0.2, a1 = ((k + 1) / g.spokes) * TAU - 0.2;
        g.holes.push([...L.arcPts(g.x, g.y, g.rin, a0 + 0.06, a1 - 0.06, 14), ...L.arcPts(g.x, g.y, g.hub * 1.35, a1 - 0.22, a0 + 0.22, 8)]);
      }
    });
    const bal = (m.bal = { x: mx + 0.4 * Rm, y: my + 0.4 * Rm, r: 0.27 * Rm });
    bal.disc = E.circle(bal.x, bal.y, bal.r + 1.5 * u, 48);
    bal.out = E.circle(bal.x, bal.y, bal.r, 72);
    bal.inn = E.circle(bal.x, bal.y, 0.82 * bal.r, 60);
    bal.tone = E.torusTone(bal.x, bal.y, 0.82 * bal.r, bal.r);
    bal.lines = [E.rings(bal.x, bal.y, 0.83 * bal.r, 0.995 * bal.r, 3 * u), E.radial(bal.x, bal.y, 0.82 * bal.r, bal.r, 90)];
    // 主夹板：平的，右下略暗；每只轮在板上投一弯影
    const occ = [...m.gears, bal];
    m.plateTone = (x, y) => {
      let t = 0.24 + 0.2 * wk.clamp(0.5 - ((x - mx) * LT[0] + (y - my) * LT[1]) / (Rm * 1.7));
      for (const g of occ) if (Math.hypot(x - g.x - 7 * u, y - g.y - 8 * u) < g.r + 3 * u) { t += 0.36; break; }
      if (Math.hypot(x - mx, y - my) > 0.955 * Rm) t += 0.25;
      return wk.clamp(t);
    };
    m.plateLines = [E.parallel(mx - Rm, my - Rm, 2 * Rm, 2 * Rm, 0, 4.2 * u), E.parallel(mx - Rm, my - Rm, 2 * Rm, 2 * Rm, 1.0, 4.4 * u)];
    m.shadowTone = (x, y) => 0.5 * wk.smoothstep(1.3, 0.98, Math.hypot(x - mx - 0.13 * Rm, y - my - 0.16 * Rm) / Rm);
    m.shadowLines = [E.parallel(mx - 1.2 * Rm, my - 1.1 * Rm, 2.8 * Rm, 2.6 * Rm, 0, 5 * u)];
    m.screws = [0.5, 2.55, 4.3].map((a) => [mx + Math.cos(a) * 0.86 * Rm, my + Math.sin(a) * 0.86 * Rm, a]);

    // —— 引线标注 ——
    B.labels = [
      { from: [cx + kw * 0.8, ky], to: [cx + 0.62 * R, cy - 1.3 * R], ch: 'a' },
      { from: [cx + 0.66 * R, cy - 0.66 * R], to: [cx + 1.22 * R, cy - 0.98 * R], ch: 'b' },
      { from: [cx + 0.42 * R, cy - 0.33 * R], to: [cx + 1.36 * R, cy - 0.42 * R], ch: 'c' },
      { from: [sub.x + sub.r * 0.72, sub.y + sub.r * 0.5], to: [cx + 1.26 * R, cy + 0.84 * R], ch: 'd' },
      { from: [m.gears[0].x - m.gears[0].r * 0.5, m.gears[0].y + m.gears[0].r * 0.55], to: [mx - 1.12 * Rm, my + 1.08 * Rm], ch: 'e' },
      { from: [bal.x + bal.r * 0.64, bal.y + bal.r * 0.64], to: [mx + 1.12 * Rm, my + 1.08 * Rm], ch: 'f' },
    ];
    return (memo[key] = B);
  }

  // 图一：怀表
  function watch(g, s, B, st) {
    const w = B.w, u = B.u, { cx, cy, R } = w, q = (k) => wk.clamp(st[k] ?? 0), W2 = [0.7 * u, 2.5 * u], step = 4 * u;
    // 落影
    g.save();
    clipOut(g, w.caseOut);
    E.shade(g, { layers: w.shadowLines, tone: w.shadowTone, width: [0.7 * u, 1.9 * u], step, progress: q('shadow') });
    g.restore();
    // 表链
    w.links.forEach((l, i) => {
      const k = wk.stagger(q('chain'), i, w.links.length, 0, 1, 0.8);
      if (k <= 0) return;
      E.outline(g, l.out, { width: 1.3 * u, closed: true, swell: 0.9, progress: k });
      if (l.face) { E.outline(g, l.inn, { width: 1 * u, closed: true, progress: k }); E.outline(g, l.mid, { width: 0.9 * u, progress: wk.seg(k, 0.5, 1) }); }
      else E.shade(g, { clip: E.path(l.out), layers: [E.parallel(l.out[0][0] - 0.1 * R, l.out[0][1] - 0.1 * R, 0.2 * R, 0.2 * R, 0.9, 2.6 * u)], tone: 0.75, width: [0.8 * u, 1.5 * u], step: 6 * u, progress: wk.seg(k, 0.4, 1), order: 'seq' });
    });
    E.outline(g, w.bar, { width: 1.3 * u, closed: true, swell: 0.9, progress: wk.seg(q('chain'), 0.9, 1) });
    // 提环（被表冠、表颈挡住的部分不刻）
    g.save();
    clipOut(g, w.crown);
    clipOut(g, w.neck);
    E.shade(g, { clip: E.path(w.bowOut, w.bowIn), rule: 'evenodd', layers: w.bowLines, tone: w.bowTone, width: W2, step, progress: q('crown') });
    E.outline(g, w.bowOut, { width: 1.5 * u, closed: true, swell: 0.8, progress: q('out') });
    E.outline(g, w.bowIn, { width: 1.1 * u, closed: true, progress: q('out') });
    g.restore();
    // 表颈、表冠
    g.save();
    clipOut(g, w.caseOut);
    E.shade(g, { clip: E.path(w.neck), layers: w.neckLines, tone: w.neckTone, width: W2, step, progress: q('crown') });
    E.outline(g, w.neck, { width: 1.4 * u, closed: true, swell: 0.8, progress: q('out') });
    g.restore();
    E.shade(g, { clip: E.path(w.crown), layers: w.crownLines, tone: w.crownTone, width: W2, step, progress: q('crown') });
    E.outline(g, w.crown, { width: 1.5 * u, closed: true, swell: 0.9, progress: q('out') });
    // 表壳与表圈
    E.shade(g, { clip: E.path(w.caseOut, w.bezelIn), rule: 'evenodd', layers: w.ringLines, tone: w.ringTone, width: W2, step, progress: q('shade') });
    E.outline(g, w.caseOut, { width: 1.8 * u, closed: true, swell: 1, progress: q('out') });
    E.outline(g, w.groove, { width: 0.9 * u, closed: true, progress: wk.seg(q('out'), 0.3, 1) });
    E.outline(g, w.bezelIn, { width: 1.3 * u, closed: true, progress: wk.seg(q('out'), 0.5, 1) });
    // 表盘
    E.shade(g, { clip: E.path(w.bezelIn), layers: w.dialLines, tone: w.dialTone, width: [0.6 * u, 1.9 * u], step, dots: 0.2, progress: q('dial'), cuts: [0.42] });
    const sub = w.sub;
    E.shade(g, { clip: E.path(E.circle(sub.x, sub.y, sub.r, 40)), layers: w.subLines, tone: w.subTone, width: [0.6 * u, 1.7 * u], step, dots: 0.2, progress: q('dial') });
    const tr = q('track');
    E.outline(g, E.circle(cx, cy, 0.8 * R, 110), { width: 0.9 * u, closed: true, progress: wk.seg(tr, 0, 0.5) });
    E.outline(g, E.circle(cx, cy, 0.755 * R, 110), { width: 0.9 * u, closed: true, progress: wk.seg(tr, 0.1, 0.6) });
    w.ticks.forEach((t, i) => E.outline(g, [t.p0, t.p1], { width: (t.big ? 2.2 : 0.9) * u, progress: wk.stagger(tr, i, 60, 0.3, 1, 0.9) }));
    E.outline(g, E.circle(sub.x, sub.y, sub.r, 48), { width: 1.1 * u, closed: true, swell: 0.6, progress: wk.seg(tr, 0.4, 0.9) });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU - Math.PI / 2, k = wk.seg(tr, 0.5, 1); if (k > 0) E.outline(g, [[sub.x + Math.cos(a) * sub.r * 0.8, sub.y + Math.sin(a) * sub.r * 0.8], [sub.x + Math.cos(a) * sub.r * 0.94, sub.y + Math.sin(a) * sub.r * 0.94]], { width: 0.9 * u, progress: k }); }
    ROMAN.forEach((str, i) => {
      if (!str) return;
      const a = (i / 12) * TAU - Math.PI / 2;
      E.numeral(g, str, { x: cx + Math.cos(a) * 0.61 * R, y: cy + Math.sin(a) * 0.61 * R, size: 0.15 * R, rot: a + Math.PI / 2, progress: wk.stagger(q('num'), i, 12, 0, 1, 0.6) });
    });
    // 指针：时针、分针密排线近乎全黑；秒针一秒一格
    const h = q('hands');
    if (h > 0) {
      const sec = 38 + Math.floor(s.gt) + wk.ease.cubicOut(wk.clamp((s.gt % 1) / 0.14)), sa = (sec / 60) * TAU - Math.PI / 2;
      const tip = [sub.x + Math.cos(sa) * sub.r * 0.78, sub.y + Math.sin(sa) * sub.r * 0.78], tail = [sub.x - Math.cos(sa) * sub.r * 0.28, sub.y - Math.sin(sa) * sub.r * 0.28];
      E.outline(g, [tail, tip], { width: 1.5 * u, progress: wk.seg(h, 0.6, 1) });
      E.outline(g, E.circle(sub.x, sub.y, 0.1 * sub.r, 12), { width: 2.4 * u, closed: true, progress: wk.seg(h, 0.6, 1) });
      [[w.hour, 0, 0.6], [w.minute, 0.25, 0.85]].forEach(([poly, a, b]) => {
        const k = wk.seg(h, a, b);
        g.save();
        g.fillStyle = P.paper;
        g.globalAlpha = wk.seg(k, 0, 0.3);
        g.fill(E.path(poly));
        g.restore();
        E.shade(g, { clip: E.path(poly), layers: w.handLines, tone: 1, width: [1.9 * u, 1.9 * u], step: 12 * u, progress: k, order: 'seq' });
        E.outline(g, poly, { width: 1.2 * u, closed: true, progress: k });
      });
      const k = wk.seg(h, 0.7, 1), cap = E.circle(cx, cy, 0.04 * R, 20);
      g.save(); g.fillStyle = P.paper; g.globalAlpha = k; g.fill(E.path(cap)); g.restore();
      E.outline(g, cap, { width: 1.6 * u, closed: true, swell: 1, progress: k });
      E.outline(g, E.circle(cx, cy, 0.012 * R, 8), { width: 2 * u, closed: true, progress: k });
    }
  }

  // 一只轮：齿形外廓、轮辐之间的空、轮面的同心雕线；ang 为转角
  function gear(g, G, ang, B, po, ps, pointed) {
    const u = B.u, step = 4 * u;
    let body;
    if (pointed) {
      body = [];
      for (let i = 0; i < G.z; i++) { const a = ang + (i / G.z) * TAU, dz = TAU / G.z; body.push([G.x + Math.cos(a) * G.r, G.y + Math.sin(a) * G.r], [G.x + Math.cos(a + dz * 0.3) * (G.r - G.th), G.y + Math.sin(a + dz * 0.3) * (G.r - G.th)], [G.x + Math.cos(a + dz * 0.85) * (G.r - G.th * 0.9), G.y + Math.sin(a + dz * 0.85) * (G.r - G.th * 0.9)]); }
    } else body = L.gearPts(G.x, G.y, G.r, G.z, G.th, ang).slice(0, -1);
    const holes = G.holes.map((h) => rot(h, G.x, G.y, ang));
    if (ps > 0) {
      if (holes.length) E.shade(g, { clip: E.path(...holes), layers: G.holeLines, tone: 0.6, width: [0.7 * u, 1.5 * u], step: 8 * u, progress: ps, order: 'seq' });
      E.shade(g, { clip: E.path(body, ...holes), rule: 'evenodd', layers: G.lines, tone: G.tone, width: [0.6 * u, 2.1 * u], step, progress: ps, cuts: [0.5] });
    }
    E.outline(g, body, { width: 1.3 * u, closed: true, swell: 0.9, progress: po });
    holes.forEach((h) => E.outline(g, h, { width: 1 * u, closed: true, swell: 0.6, progress: wk.seg(po, 0.4, 1) }));
    if (!G.spokes) {
      // 条盒：盒盖上一圈线、中间的棘轮与螺丝
      E.outline(g, E.circle(G.x, G.y, G.r * 0.78, 60), { width: 1 * u, closed: true, progress: wk.seg(po, 0.3, 1) });
      E.outline(g, L.gearPts(G.x, G.y, G.r * 0.3, 12, G.r * 0.06, ang * 2).slice(0, -1), { width: 1.1 * u, closed: true, swell: 0.8, progress: wk.seg(po, 0.5, 1) });
    }
    E.outline(g, E.circle(G.x, G.y, G.hub * 0.55, 20), { width: 1.1 * u, closed: true, swell: 0.8, progress: wk.seg(po, 0.5, 1) });
    E.outline(g, E.circle(G.x, G.y, G.hub * 0.2, 10), { width: 2.2 * u, closed: true, progress: wk.seg(po, 0.6, 1) });
  }

  // 图二：机芯
  function movement(g, s, B, st) {
    const m = B.m, u = B.u, { mx, my, Rm } = m, q = (k) => wk.clamp(st[k] ?? 0), po = q('mvOut'), ps = q('mvShade'), step = 4 * u, gt = s.gt;
    if (po <= 0) return;
    g.save();
    clipOut(g, m.plate);
    E.shade(g, { layers: m.shadowLines, tone: m.shadowTone, width: [0.7 * u, 1.9 * u], step, progress: ps });
    g.restore();
    // 主夹板（各轮盖住的地方不刻）
    g.save();
    [...m.gears, m.bal].forEach((G) => clipOut(g, G.disc));
    E.shade(g, { clip: E.path(m.plate), layers: m.plateLines, tone: m.plateTone, width: [0.6 * u, 2 * u], step, dots: 0.1, progress: ps, cuts: [0.5] });
    m.screws.forEach(([x, y, a]) => {
      E.outline(g, E.circle(x, y, 0.04 * Rm, 18), { width: 1.2 * u, closed: true, swell: 1, progress: wk.seg(po, 0.5, 1) });
      E.outline(g, [[x - Math.cos(a) * 0.036 * Rm, y - Math.sin(a) * 0.036 * Rm], [x + Math.cos(a) * 0.036 * Rm, y + Math.sin(a) * 0.036 * Rm]], { width: 1.8 * u, progress: wk.seg(po, 0.7, 1) });
    });
    g.restore();
    E.outline(g, m.plate, { width: 1.8 * u, closed: true, swell: 1, progress: wk.seg(po, 0, 0.5) });
    E.outline(g, m.plateIn, { width: 0.9 * u, closed: true, progress: wk.seg(po, 0.1, 0.6) });
    // 轮系：自下而上，上面的轮盖住下面的
    const tick = (Math.floor(gt * 3) + wk.ease.cubicOut(wk.clamp(((gt * 3) % 1) / 0.3))) * (TAU / 15);
    m.gears.forEach((G, i) => {
      g.save();
      [...m.gears.slice(i + 1), m.bal].forEach((H) => clipOut(g, H.disc));
      const k = wk.stagger(po, i, m.gears.length + 1, 0.15, 1, 0.5);
      gear(g, G, i === 4 ? -tick : gt * G.speed, B, k, wk.stagger(ps, i, m.gears.length + 1, 0, 1, 0.4), i === 4);
      g.restore();
    });
    // 摆轮与游丝：来回摆，游丝跟着一松一紧
    const bal = m.bal, ba = 1.15 * Math.sin(gt * TAU * 1.5), kb = wk.seg(po, 0.6, 1), kbs = wk.seg(ps, 0.5, 1);
    E.shade(g, { clip: E.path(bal.out, bal.inn), rule: 'evenodd', layers: bal.lines, tone: bal.tone, width: [0.6 * u, 2.1 * u], step, progress: kbs });
    E.outline(g, bal.out, { width: 1.5 * u, closed: true, swell: 1, progress: kb });
    E.outline(g, bal.inn, { width: 1 * u, closed: true, progress: kb });
    const arm = rot([[bal.x - 0.82 * bal.r, bal.y - 0.07 * bal.r], [bal.x + 0.82 * bal.r, bal.y - 0.07 * bal.r], [bal.x + 0.82 * bal.r, bal.y + 0.07 * bal.r], [bal.x - 0.82 * bal.r, bal.y + 0.07 * bal.r]], bal.x, bal.y, ba + 0.6);
    const spiral = [];
    for (let i = 0; i <= 150; i++) { const f = i / 150, a = f * (5.5 * TAU - ba) + ba + 0.6, r = (0.1 + 0.56 * f) * bal.r; spiral.push([bal.x + Math.cos(a) * r, bal.y + Math.sin(a) * r]); }
    E.outline(g, spiral, { width: 0.9 * u, progress: kb });
    g.save(); g.fillStyle = P.paper; g.globalAlpha = kb; g.fill(E.path(arm)); g.restore();
    E.shade(g, { clip: E.path(arm), layers: [E.parallel(bal.x - bal.r, bal.y - bal.r, 2 * bal.r, 2 * bal.r, ba + 0.6, 3 * u)], tone: 0.5, width: [0.7 * u, 1.4 * u], step: 10 * u, progress: kbs, order: 'seq' });
    E.outline(g, arm, { width: 1.1 * u, closed: true, progress: kb });
    E.outline(g, E.circle(bal.x, bal.y, 0.09 * bal.r, 14), { width: 1.2 * u, closed: true, swell: 1, progress: kb });
    for (let i = 0; i < 8; i++) { const a = ba + (i / 8) * TAU; E.outline(g, E.circle(bal.x + Math.cos(a) * bal.r * 1.0, bal.y + Math.sin(a) * bal.r * 1.0, 0.035 * bal.r, 8), { width: 1.4 * u, closed: true, progress: kb }); }
  }

  wk.film = {
    views(s) {
      const W = s.W, H = s.H;
      return {
        full: { cx: W / 2, cy: H / 2, zoom: 1 },
        watch: { cx: 0.32 * W, cy: 0.47 * H, zoom: 1.38 },
        dial: { cx: 0.32 * W, cy: 0.515 * H, zoom: 2.45 },
        move: { cx: 0.715 * W, cy: 0.47 * H, zoom: 1.85 },
      };
    },
    /**
     * 一路不停的镜头（按全片时间）：图一 → 推近表盘 → 横移到图二 → 拉回整张图版。
     * 每一段匀速滑行、两头缓起缓停；横移前先拉远，免得雕线在画面上扫得太快。
     */
    cam(s) {
      const V = wk.film.views(s), g = s.gt;
      // 匀速滑行：前 a 段缓起、后 b 段缓停
      const glide = (x, a = 0.25, b = 0.25) => { const v = 1 / (1 - a / 2 - b / 2); return x < a ? (v * x * x) / (2 * a) : x > 1 - b ? 1 - (v * (1 - x) * (1 - x)) / (2 * b) : v * (x - a / 2); };
      if (g < 6) return L.blendView(V.watch, V.dial, glide(wk.seg(g, 3.0, 5.0)));
      if (g < 12) {
        // 先拉远（特写里粗黑的数字多，起得更缓），再横移，到了图二再推近
        const kp = glide(wk.seg(g, 8.0, 10.5)), mid = Math.log(1.45);
        const z = g < 9.6 ? wk.lerp(Math.log(V.dial.zoom), mid, glide(wk.seg(g, 6.4, 9.2), 0.4, 0.25)) : wk.lerp(mid, Math.log(V.move.zoom), glide(wk.seg(g, 10.0, 11.4)));
        return { cx: wk.lerp(V.dial.cx, V.move.cx, kp), cy: wk.lerp(V.dial.cy, V.move.cy, kp), zoom: Math.exp(z) };
      }
      return L.blendView(V.move, V.full, glide(wk.seg(g, 12.9, 15.3)));
    },
    /** 已经雕完的部分：'watch' 图一的外观，'dial' 再加表盘与指针，'all' 再加机芯 */
    done(upto) {
      const st = { out: 1, shade: 1, crown: 1, chain: 1, shadow: 1 };
      if (upto !== 'watch') Object.assign(st, { track: 1, num: 1, dial: 1, hands: 1 });
      if (upto === 'all') Object.assign(st, { mvOut: 1, mvShade: 1 });
      return st;
    },
    /**
     * 画一帧。st 各项 0..1：out 外廓、shade 表壳雕线、crown 表冠与提环、chain 表链、shadow 落影、
     * track 刻度、num 罗马数字、dial 表盘雕线、hands 指针、mvOut 机芯外廓、mvShade 机芯雕线、frame 边框、labels 引线、caption 图注。
     */
    scene(ctx, s, st) {
      const B = build(s), u = s.u, q = (k) => wk.clamp(st[k] ?? 0), v = wk.film.cam(s);
      E.paper(ctx, s);
      ctx.save();
      L.view(ctx, s, v);
      E.plateMark(ctx, ...B.mark, u);
      watch(ctx, s, B, st);
      movement(ctx, s, B, st);
      E.frame(ctx, ...B.frame, { u, progress: q('frame') });
      B.labels.forEach((l, i) => E.leader(ctx, l.from, l.to, l.ch, { size: 26 * u, u, progress: wk.stagger(q('labels'), i, B.labels.length, 0, 1, 0.6) }));
      const cap = q('caption'), fy = B.frame[1] + B.frame[3];
      E.text(ctx, '图一', { x: B.w.cx, y: fy - 0.035 * s.H, size: 24 * u, align: 'center', spacing: 0.2, progress: wk.seg(q('labels'), 0.3, 0.7) });
      E.text(ctx, '图二', { x: B.m.mx, y: fy - 0.035 * s.H, size: 24 * u, align: 'center', spacing: 0.2, progress: wk.seg(q('labels'), 0.5, 0.9) });
      E.text(ctx, '图版十二　怀表', { x: s.W / 2, y: fy + 0.042 * s.H, size: 36 * u, align: 'center', spacing: 0.35, progress: wk.seg(cap, 0, 0.6) });
      E.text(ctx, 'a 表冠　b 表圈　c 指针　d 秒盘　e 条盒轮　f 摆轮与游丝', { x: s.W / 2, y: fy + 0.088 * s.H, size: 21 * u, align: 'center', spacing: 0.12, progress: wk.seg(cap, 0.35, 1) });
      ctx.restore();
    },
  };
})();

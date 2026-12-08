// 全片同一页：羊皮纸上的缠枝边框、「春」字首字、两段正文、拱顶画心（金底、青金圆、开花的枝与鸟）。
(function () {
  const G = wk.gilded, P = wk.gilded.palette;
  const memo = {};
  const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  function build(s) {
    const key = `${s.W}x${s.H}`;
    if (memo[key]) return memo[key];
    const W = s.W, H = s.H, u = s.u;
    // —— 边框带：外框、内框、两道金条、中线（缠枝走这里）、四角金块 ——
    const ox = 0.03 * W, oy = 0.05 * H, ow = 0.94 * W, oh = 0.9 * H, band = 0.066 * H, bar = 0.011 * H;
    const strips = (x, y, w, h, t) => [rect(x, y, w, t), rect(x, y + h - t, w, t), rect(x, y + t, t, h - 2 * t), rect(x + w - t, y + t, t, h - 2 * t)];
    const bars = [...strips(ox, oy, ow, oh, bar), ...strips(ox + band - bar, oy + band - bar, ow - 2 * (band - bar), oh - 2 * (band - bar), bar)];
    const m = band / 2;
    const mid = { x0: ox + m, y0: oy + m, x1: ox + ow - m, y1: oy + oh - m };
    const vineA = [[mid.x0 + band * 0.7, mid.y0], [mid.x1 - band * 0.7, mid.y0]], vineB = [[mid.x0, mid.y0 + band * 0.7], [mid.x0, mid.y1 - band * 0.7]];
    const vineC = [[mid.x1, mid.y0 + band * 0.7], [mid.x1, mid.y1 - band * 0.7]], vineD = [[mid.x0 + band * 0.7, mid.y1], [mid.x1 - band * 0.7, mid.y1]];
    const corners = [[ox, oy], [ox + ow - band, oy], [ox, oy + oh - band], [ox + ow - band, oy + oh - band]].map(([x, y]) => rect(x, y, band, band));
    // —— 首字与正文 ——
    const ini = { x: 0.098 * W, y: 0.165 * H, size: 0.3 * H, char: '春' };
    const side = { x: ini.x + ini.size + 0.018 * W, y: ini.y + 0.07 * H, size: 46 * u, lines: ['风过小园中', '枝头花先发', '一鸟来相问'] };
    const below = { x: ini.x, y: ini.y + ini.size + 0.085 * H, size: 42 * u, lines: ['问花几时开，花说昨夜开。', '鸟就留下来，唱了一整春。'] };
    // 正文下方的一条装饰带：朱红与青金交替的小段 + 金点
    const fillerY = below.y + 1.55 * 42 * u + 0.05 * H, filler = [];
    for (let i = 0; i < 12; i++) filler.push({ poly: rect(ini.x + i * 0.028 * W, fillerY, 0.022 * W, 0.012 * H), color: i % 2 ? P.lapis : P.vermilion });
    // 正文下方三枚金底小圆章：各开一朵花
    const medals = [0, 1, 2].map((i) => { const c = [ini.x + 0.055 * W + i * 0.115 * W, fillerY + 0.13 * H], r = 0.062 * H; return { c, r, disk: G.circle(c[0], c[1], r, r, 48), ring: G.circle(c[0], c[1], r + 0.012 * H, r + 0.012 * H, 48), petals: Array.from({ length: i === 1 ? 6 : 5 }, (_, k) => G.petal(c[0], c[1], r * 0.72, (k / (i === 1 ? 6 : 5)) * Math.PI * 2 - Math.PI / 2, 0.8, 12)), leaves: [G.leaf(c[0], c[1], r * 0.8, Math.PI * 0.75 + i, 0.4, 8), G.leaf(c[0], c[1], r * 0.8, Math.PI * 0.25 - i, 0.4, 8)], color: [P.vermilion, P.lapis, P.blossom][i] }; });
    // —— 画心：拱顶框（朱红外环、青金内环、金底） ——
    const ax = 0.47 * W, ay = 0.13 * H, aw = 0.435 * W, ah = 0.74 * H, ring = 0.018 * H;
    const arch0 = G.arch(ax, ay, aw, ah), arch1 = G.arch(ax + ring, ay + ring, aw - 2 * ring, ah - 2 * ring), arch2 = G.arch(ax + ring * 2, ay + ring * 2, aw - 4 * ring, ah - 4 * ring);
    const gx0 = ax + ring * 2, gx1 = ax + aw - ring * 2, gy1 = ay + ah - ring * 2;
    // 地面：起伏的绿坡
    const hill = [[gx0, gy1]];
    for (let i = 0; i <= 24; i++) { const q = i / 24; hill.push([wk.lerp(gx0, gx1, q), gy1 - (0.1 + 0.05 * Math.sin(q * 5.5 + 0.6) + 0.04 * Math.sin(q * 13)) * H]); }
    hill.push([gx1, gy1]);
    const hillDots = Array.from({ length: 14 }, (_, i) => { const q = (i + 0.5) / 14; return [wk.lerp(gx0, gx1, q), gy1 - (0.03 + 0.04 * ((i * 7) % 3) / 2) * H]; });
    // 青金圆（鸟身后的装饰圆）
    const rc = [0.705 * W, 0.42 * H], rr = 0.165 * H;
    const roundel = G.circle(rc[0], rc[1], rr, rr, 60);
    const rimDots = Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; return [rc[0] + Math.cos(a) * (rr + 0.014 * H), rc[1] + Math.sin(a) * (rr + 0.014 * H)]; });
    // 开花的枝：从画框左边伸进来
    const spine = [[gx0 - 4 * u, 0.66 * H], [0.56 * W, 0.6 * H], [0.65 * W, 0.555 * H], [0.75 * W, 0.535 * H], [0.84 * W, 0.47 * H]];
    const br = G.branch(spine, 30 * u, 7 * u), twig = G.branch([[0.6 * W, 0.58 * H], [0.615 * W, 0.5 * H], [0.6 * W, 0.42 * H]], 12 * u, 4 * u), twig2 = G.branch([[0.78 * W, 0.52 * H], [0.81 * W, 0.6 * H], [0.835 * W, 0.64 * H]], 10 * u, 3 * u);
    const leaves = [[0.535 * W, 0.6 * H, -2.2], [0.585 * W, 0.6 * H, 0.9], [0.67 * W, 0.555 * H, 1.2], [0.8 * W, 0.5 * H, -1.9], [0.612 * W, 0.47 * H, -0.5], [0.83 * W, 0.62 * H, 0.6]].map(([x, y, a]) => G.leaf(x, y, 0.065 * H, a, 0.42, 10));
    const blossomsAt = [[0.6 * W, 0.42 * H, 1], [0.625 * W, 0.5 * H, 0.8], [0.52 * W, 0.63 * H, 0.9], [0.72 * W, 0.53 * H, 0.75], [0.845 * W, 0.465 * H, 1], [0.835 * W, 0.645 * H, 0.8], [0.57 * W, 0.575 * H, 0.7]];
    const blossoms = blossomsAt.map(([x, y, sc], i) => ({ c: [x, y], r: 0.034 * H * sc, petals: Array.from({ length: 5 }, (_, k) => G.petal(x, y, 0.034 * H * sc, (k / 5) * Math.PI * 2 + i * 0.7, 0.85, 12)) }));
    // 鸟：停在枝上，朝左（朱红胸、青金背与尾、象牙白脸颊）
    const bx = 0.705 * W, by = 0.475 * H, S = 0.11 * H;
    const ell = (cx, cy, rx, ry, rot, n = 30) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, x = Math.cos(a) * rx, y = Math.sin(a) * ry; return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]; });
    const bird = {
      tail: [[bx + S * 0.35, by + S * 0.1], [bx + S * 1.25, by + S * 0.55], [bx + S * 1.32, by + S * 0.66], [bx + S * 1.15, by + S * 0.68], [bx + S * 0.25, by + S * 0.32]],
      body: ell(bx, by, S * 0.62, S * 0.4, 0.38),
      breast: ell(bx - S * 0.18, by + S * 0.1, S * 0.4, S * 0.28, 0.6),
      wing: [[bx - S * 0.1, by - S * 0.22], [bx + S * 0.35, by - S * 0.2], [bx + S * 0.78, by + S * 0.12], [bx + S * 0.5, by + S * 0.28], [bx + S * 0.02, by + S * 0.12]],
      head: ell(bx - S * 0.5, by - S * 0.32, S * 0.28, S * 0.26, 0),
      cheek: ell(bx - S * 0.56, by - S * 0.24, S * 0.13, S * 0.09, 0.3),
      beak: [[bx - S * 0.75, by - S * 0.36], [bx - S * 0.98, by - S * 0.3], [bx - S * 0.75, by - S * 0.26]],
      eye: [bx - S * 0.55, by - S * 0.37],
      legs: [[[bx - S * 0.08, by + S * 0.36], [bx - S * 0.12, by + S * 0.55]], [[bx + S * 0.1, by + S * 0.36], [bx + S * 0.08, by + S * 0.53]]],
      feathers: [0, 1, 2].map((i) => [[bx + S * (0.05 + i * 0.16), by - S * 0.12 + i * S * 0.06], [bx + S * (0.35 + i * 0.16), by + S * 0.08 + i * S * 0.06]]),
    };
    return (memo[key] = { medals, bars, corners, vineA, vineB, vineC, vineD, band, ini, side, below, filler, arch0, arch1, arch2, hill, hillDots, roundel, rimDots, rc, rr, br, twig, twig2, leaves, blossoms, bird, outer: rect(ox, oy, ow, oh), inner: rect(ox + band, oy + band, ow - 2 * band, oh - 2 * band) });
  }

  wk.film = {
    views(s) {
      const O = build(s);
      return {
        full: { cx: 0.5 * s.W, cy: 0.5 * s.H, zoom: 1 },
        initial: { cx: O.ini.x + O.ini.size / 2, cy: O.ini.y + O.ini.size / 2, zoom: 2.6 },
        corner: { cx: 0.25 * s.W, cy: 0.37 * s.H, zoom: 1.65 },
        bird: { cx: 0.69 * s.W, cy: 0.5 * s.H, zoom: 1.32 },
      };
    },
    blend: G.blendView,
    /**
     * st（各 0..1）：iniLine iniFill iniGold iniCurl · frame bars vine corners · text filler ·
     * panLine panFill panGold trace · sheen（整页高光扫过的位置，不给则不扫）
     */
    scene(ctx, s, v0, st) {
      const O = build(s), u = s.u, v = G.clampView(s, v0), phase = G.phaseOf(s, v);
      ctx.save();
      G.view(s, v)(ctx);
      G.parchment(ctx, s);
      const sheen = st.sheen;
      // —— 边框 ——
      G.gold(ctx, s, O.bars, { progress: st.bars ?? 0, phase, sheen, sheet: 0.06 * s.H, seed: 3 });
      if ((st.frame ?? 0) > 0) [O.outer, O.inner].forEach((r, i) => G.outline(ctx, r, { u, progress: wk.seg(st.frame, i * 0.2, 0.8 + i * 0.2), width: 2 * u }));
      const vk = st.vine ?? 0, amp = O.band * 0.27, per = O.band * 2.3;
      [O.vineA, O.vineB, O.vineC, O.vineD].forEach((p, i) => G.vine(ctx, s, p, { progress: wk.seg(vk, i < 2 ? 0 : 0.35, i < 2 ? 0.75 : 1), amp, period: per, seed: 11 + i, flowers: i % 2 ? [P.lapis, P.vermilion] : [P.vermilion, P.lapis] }));
      G.gold(ctx, s, O.corners, { progress: st.corners ?? 0, phase, sheen, punch: true, sheet: O.band / 2, seed: 5 });
      if ((st.corners ?? 0) >= 1) O.corners.forEach((c, i) => {
        const cx = (c[0][0] + c[1][0]) / 2, cy = (c[0][1] + c[2][1]) / 2, r = O.band * 0.2;
        for (let k = 0; k < 4; k++) { const pt = G.petal(cx, cy, r * 1.6, (k / 4) * Math.PI * 2 + Math.PI / 4, 0.9, 10); G.flat(ctx, s, pt, { color: i % 2 ? P.lapis : P.vermilion }); G.outline(ctx, pt, { u, width: 1 * u }); }
        G.goldDot(ctx, cx, cy, r * 0.45);
      });
      // —— 首字与正文 ——
      G.initial(ctx, s, O.ini, { line: st.iniLine, fill: st.iniFill, gold: st.iniGold, curl: st.iniCurl, phase, sheen });
      G.script(ctx, O.side.lines, { x: O.side.x, y: O.side.y, size: O.side.size, progress: wk.seg(st.text ?? 0, 0, 0.45), lead: 1.75 });
      G.script(ctx, O.below.lines, { x: O.below.x, y: O.below.y, size: O.below.size, progress: wk.seg(st.text ?? 0, 0.45, 1), rubric: true });
      if ((st.filler ?? 0) > 0) O.filler.forEach((f, i) => { const e = wk.stagger(st.filler, i, O.filler.length, 0, 1, 0.5); if (e > 0) { G.flat(ctx, s, f.poly, { color: f.color, progress: e, angle: 0 }); G.outline(ctx, f.poly, { u, width: 1 * u, progress: e }); } });
      const mk = st.medals ?? 0;
      if (mk > 0) O.medals.forEach((md, i) => {
        const e = wk.stagger(mk, i, 3, 0, 1, 0.4);
        if (e <= 0) return;
        G.flat(ctx, s, md.ring, { color: P.lapis, hole: md.disk, progress: wk.seg(e, 0, 0.4) });
        G.gold(ctx, s, md.disk, { progress: wk.seg(e, 0.2, 0.7), phase, sheen, punch: true, sheet: md.r * 0.7, seed: 30 + i });
        md.leaves.forEach((l) => G.flat(ctx, s, l, { color: P.malachite, progress: wk.seg(e, 0.5, 0.8) }));
        md.petals.forEach((p) => G.flat(ctx, s, p, { color: md.color, progress: wk.seg(e, 0.6, 0.95) }));
        [md.ring, md.disk, ...md.leaves, ...md.petals].forEach((l) => G.outline(ctx, l, { u, progress: wk.seg(e, 0, 0.6), width: 1.4 * u }));
        G.goldDot(ctx, md.c[0], md.c[1], md.r * 0.18, { progress: wk.seg(e, 0.85, 1) });
      });
      // —— 画心 ——
      const pf = st.panFill ?? 0, pl = st.panLine ?? 0, B = O.bird;
      const F = (pts, col, a, b, o = {}) => pf > 0 && G.flat(ctx, s, pts, { color: col, progress: wk.seg(pf, a, b), ...o });
      F(O.arch0, P.vermilion, 0, 0.25, { hole: O.arch1 });
      F(O.arch1, P.lapis, 0.05, 0.3, { hole: O.arch2 });
      G.gold(ctx, s, O.arch2, { progress: st.panGold ?? 0, phase, sheen, punch: true, sheet: 0.075 * s.H, seed: 8 });
      F(O.roundel, P.lapis, 0.1, 0.35, { light: P.lapisLight, angle: 1.2 });
      F(O.hill, P.malachite, 0.15, 0.4, { light: P.malachiteLight, angle: 0 });
      F(O.br, P.umber, 0.3, 0.5, { angle: 0 }); F(O.twig, P.umber, 0.35, 0.5); F(O.twig2, P.umber, 0.38, 0.52);
      O.leaves.forEach((l, i) => F(l, i % 2 ? P.malachite : P.malachiteLight, 0.4 + i * 0.03, 0.6 + i * 0.03));
      F(B.tail, P.lapis, 0.55, 0.7, { light: P.lapisLight }); F(B.body, P.lapis, 0.55, 0.72, { light: P.lapisLight }); F(B.breast, P.vermilion, 0.6, 0.78);
      F(B.wing, '#1B3576', 0.65, 0.8, { light: P.lapisLight }); F(B.head, P.lapis, 0.68, 0.82, { light: P.lapisLight }); F(B.cheek, P.ivory, 0.75, 0.86); F(B.beak, P.umber, 0.78, 0.88);
      O.blossoms.forEach((b, i) => b.petals.forEach((p) => F(p, i % 3 === 1 ? P.ivory : P.blossom, 0.7 + i * 0.03, 0.85 + i * 0.02, { edge: 3 })));
      // 勾线
      if (pl > 0) {
        const lines = [O.arch0, O.arch1, O.arch2, O.roundel, O.hill, O.br, O.twig, O.twig2, ...O.leaves, B.tail, B.body, B.breast, B.wing, B.head, B.cheek, B.beak, ...O.blossoms.flatMap((b) => b.petals)];
        lines.forEach((l, i) => G.outline(ctx, l, { u, progress: wk.stagger(pl, i, lines.length, 0, 1, 0.85), width: (i < 3 ? 2 : 1.6) * u }));
        B.legs.forEach((l) => G.outline(ctx, l, { u, progress: pl, closed: false, width: 2 * u }));
      }
      // 白描、点饰与金点
      const tk = st.trace ?? 0;
      if (tk > 0) {
        G.tracery(ctx, G.circle(O.rc[0], O.rc[1], O.rr * 0.93, O.rr * 0.93, 60).concat([[O.rc[0] + O.rr * 0.93, O.rc[1]]]), { u, progress: tk, width: 1.6 * u });
        O.rimDots.forEach((d, i) => G.goldDot(ctx, d[0], d[1], 5 * u, { progress: wk.stagger(tk, i, O.rimDots.length, 0, 1, 0.6) }));
        B.feathers.forEach((f) => G.tracery(ctx, f, { u, progress: tk }));
        O.hillDots.forEach((d, i) => { const e = wk.stagger(tk, i, O.hillDots.length, 0, 1, 0.5); if (e > 0) for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; ctx.save(); ctx.globalAlpha = e; ctx.fillStyle = P.ivory; ctx.beginPath(); ctx.arc(d[0] + Math.cos(a) * 5 * u, d[1] + Math.sin(a) * 5 * u, 2.6 * u, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } if (e > 0.5) G.goldDot(ctx, d[0], d[1], 2.4 * u); });
        O.blossoms.forEach((b, i) => G.goldDot(ctx, b.c[0], b.c[1], b.r * 0.3, { progress: wk.stagger(tk, i, O.blossoms.length, 0, 1, 0.5) }));
      }
      if (pl > 0.6) { ctx.save(); ctx.globalAlpha = wk.seg(pl, 0.6, 1); ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(B.eye[0], B.eye[1], 4.5 * u, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = P.ivory; ctx.beginPath(); ctx.arc(B.eye[0] - 1.4 * u, B.eye[1] - 1.4 * u, 1.4 * u, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
      ctx.restore();
    },
  };
})();
